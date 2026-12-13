const crypto = require('crypto');
const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

const mockOrdersCreate = jest.fn();
const mockPaymentsFetch = jest.fn();

jest.mock('razorpay', () => {
  return jest.fn().mockImplementation(() => ({
    orders: { create: mockOrdersCreate },
    payments: { fetch: mockPaymentsFetch },
  }));
});

const app = require('../../src/app');
const env = require('../../src/config/env');
const { connectDB, disconnectDB } = require('../../src/config/db');
const User = require('../../src/models/User');
const Event = require('../../src/models/Event');
const Booking = require('../../src/models/Booking');

describe('Razorpay Payment API (/api/payments)', () => {
  let userOne;
  let userTwo;
  let userOneToken;
  let userTwoToken;
  let upcomingEvent;
  let pastEvent;

  const futureDate = (daysFromNow = 10) => {
    const d = new Date();
    d.setDate(d.getDate() + daysFromNow);
    return d;
  };

  const pastDate = (daysAgo = 2) => {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    return d;
  };

  const signPayment = (orderId, paymentId, secret) =>
    crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');

  const signWebhook = (rawBody, secret) =>
    crypto.createHmac('sha256', secret).update(rawBody).digest('hex');

  beforeAll(async () => {
    if (process.env.NODE_ENV !== 'test') {
      throw new Error('Tests must run with NODE_ENV=test');
    }
    env.razorpayKeyId = 'rzp_test_unit_key';
    env.razorpayKeySecret = 'unit_test_razorpay_secret';
    env.razorpayWebhookSecret = 'unit_test_webhook_secret';
    await connectDB();
  });

  beforeEach(async () => {
    jest.clearAllMocks();

    userOne = await User.create({
      name: 'Pay User One',
      email: 'pay.one@example.com',
      password: 'hashedpassword123',
      role: 'user',
    });

    userTwo = await User.create({
      name: 'Pay User Two',
      email: 'pay.two@example.com',
      password: 'hashedpassword123',
      role: 'user',
    });

    userOneToken = jwt.sign(
      { id: userOne._id.toString(), role: userOne.role },
      env.jwtSecret,
      { expiresIn: env.jwtExpiresIn }
    );

    userTwoToken = jwt.sign(
      { id: userTwo._id.toString(), role: userTwo.role },
      env.jwtSecret,
      { expiresIn: env.jwtExpiresIn }
    );

    upcomingEvent = await Event.create({
      name: 'Razorpay Concert',
      eventCode: 'RZP-CONCERT',
      description: 'Live concert with Razorpay checkout.',
      category: 'Music',
      venue: 'Main Arena',
      date: futureDate(12),
      price: 500,
      totalSeats: 10,
      availableSeats: 10,
    });

    pastEvent = await Event.create({
      name: 'Past Concert',
      eventCode: 'RZP-PAST',
      description: 'Already ended.',
      category: 'Music',
      venue: 'Old Hall',
      date: pastDate(2),
      price: 200,
      totalSeats: 10,
      availableSeats: 10,
    });
  });

  afterEach(async () => {
    if (mongoose.connection.readyState === 1 && mongoose.connection.db) {
      await mongoose.connection.db.collection('bookings').deleteMany({});
      await mongoose.connection.db.collection('events').deleteMany({});
      await mongoose.connection.db.collection('users').deleteMany({});
    }
  });

  afterAll(async () => {
    await disconnectDB();
  });

  describe('POST /api/payments/create-order', () => {
    it('should create a Razorpay order with backend-calculated paise amount and reserve seats', async () => {
      mockOrdersCreate.mockResolvedValue({
        id: 'order_rzp_1001',
        amount: 150000,
        currency: 'INR',
      });

      const res = await request(app)
        .post('/api/payments/create-order')
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({
          eventId: upcomingEvent._id.toString(),
          ticketCount: 3,
          amount: 1, // Untrusted amount from client must be ignored
        });

      expect(res.statusCode).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toMatchObject({
        orderId: 'order_rzp_1001',
        amount: 150000,
        currency: 'INR',
        keyId: 'rzp_test_unit_key',
      });

      expect(mockOrdersCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          amount: 150000,
          currency: 'INR',
        })
      );

      const updatedEvent = await Event.findById(upcomingEvent._id);
      expect(updatedEvent.availableSeats).toBe(7);

      const booking = await Booking.findOne({ razorpayOrderId: 'order_rzp_1001' });
      expect(booking.status).toBe('pending');
      expect(booking.paymentStatus).toBe('pending');
    });

    it('should reject invalid event, past event, invalid quantity, and insufficient seats', async () => {
      const invalidIdRes = await request(app)
        .post('/api/payments/create-order')
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ eventId: 'bad-id', ticketCount: 1 });
      expect(invalidIdRes.statusCode).toBe(400);

      const pastRes = await request(app)
        .post('/api/payments/create-order')
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ eventId: pastEvent._id.toString(), ticketCount: 1 });
      expect(pastRes.statusCode).toBe(400);

      const qtyRes = await request(app)
        .post('/api/payments/create-order')
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ eventId: upcomingEvent._id.toString(), ticketCount: 0 });
      expect(qtyRes.statusCode).toBe(400);

      const seatsRes = await request(app)
        .post('/api/payments/create-order')
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ eventId: upcomingEvent._id.toString(), ticketCount: 25 });
      expect(seatsRes.statusCode).toBe(400);
    });

    it('should prevent concurrent order creation from overselling seats', async () => {
      let counter = 1;
      mockOrdersCreate.mockImplementation(async ({ amount }) => ({
        id: `order_concurrent_${counter++}`,
        amount,
        currency: 'INR',
      }));

      const [r1, r2] = await Promise.all([
        request(app)
          .post('/api/payments/create-order')
          .set('Authorization', `Bearer ${userOneToken}`)
          .send({ eventId: upcomingEvent._id.toString(), ticketCount: 7 }),
        request(app)
          .post('/api/payments/create-order')
          .set('Authorization', `Bearer ${userTwoToken}`)
          .send({ eventId: upcomingEvent._id.toString(), ticketCount: 7 }),
      ]);

      expect([r1.statusCode, r2.statusCode].sort()).toEqual([201, 400]);
      const updatedEvent = await Event.findById(upcomingEvent._id);
      expect(updatedEvent.availableSeats).toBe(3);
    });
  });

  describe('POST /api/payments/verify & /cancel-order', () => {
    const orderId = 'order_verify_101';

    beforeEach(async () => {
      mockOrdersCreate.mockResolvedValue({
        id: orderId,
        amount: 100000,
        currency: 'INR',
      });

      await request(app)
        .post('/api/payments/create-order')
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ eventId: upcomingEvent._id.toString(), ticketCount: 2 });
    });

    it('should verify valid HMAC signature and confirm booking', async () => {
      const paymentId = 'pay_valid_101';
      const signature = signPayment(orderId, paymentId, env.razorpayKeySecret);
      mockPaymentsFetch.mockResolvedValue({
        id: paymentId,
        order_id: orderId,
        amount: 100000,
        currency: 'INR',
        status: 'captured',
      });

      const res = await request(app)
        .post('/api/payments/verify')
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({
          razorpay_order_id: orderId,
          razorpay_payment_id: paymentId,
          razorpay_signature: signature,
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.data.booking.status).toBe('confirmed');
      expect(res.body.data.booking.paymentStatus).toBe('paid');

      // Duplicate verification must be rejected
      const dupRes = await request(app)
        .post('/api/payments/verify')
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({
          razorpay_order_id: orderId,
          razorpay_payment_id: paymentId,
          razorpay_signature: signature,
        });
      expect(dupRes.statusCode).toBe(409);
    });

    it('should reject invalid signature with 400 and another user with 403', async () => {
      const badSigRes = await request(app)
        .post('/api/payments/verify')
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({
          razorpay_order_id: orderId,
          razorpay_payment_id: 'pay_123',
          razorpay_signature: 'deadbeef'.repeat(8),
        });
      expect(badSigRes.statusCode).toBe(400);

      const otherUserRes = await request(app)
        .post('/api/payments/verify')
        .set('Authorization', `Bearer ${userTwoToken}`)
        .send({
          razorpay_order_id: orderId,
          razorpay_payment_id: 'pay_123',
          razorpay_signature: signPayment(orderId, 'pay_123', env.razorpayKeySecret),
        });
      expect(otherUserRes.statusCode).toBe(403);
    });

    it('should restore seats idempotently when a pending order is cancelled/failed', async () => {
      const [c1, c2] = await Promise.all([
        request(app)
          .post('/api/payments/cancel-order')
          .set('Authorization', `Bearer ${userOneToken}`)
          .send({ razorpay_order_id: orderId }),
        request(app)
          .post('/api/payments/cancel-order')
          .set('Authorization', `Bearer ${userOneToken}`)
          .send({ razorpay_order_id: orderId }),
      ]);

      expect(c1.statusCode).toBe(200);
      expect(c2.statusCode).toBe(200);

      const updatedEvent = await Event.findById(upcomingEvent._id);
      expect(updatedEvent.availableSeats).toBe(10);
    });
  });

  describe('POST /api/payments/webhook', () => {
    const orderId = 'order_webhook_202';

    beforeEach(async () => {
      mockOrdersCreate.mockResolvedValue({
        id: orderId,
        amount: 100000,
        currency: 'INR',
      });

      await request(app)
        .post('/api/payments/create-order')
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ eventId: upcomingEvent._id.toString(), ticketCount: 2 });
    });

    it('should reject invalid webhook signature with 401', async () => {
      const body = JSON.stringify({ event: 'payment.captured' });
      const res = await request(app)
        .post('/api/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Razorpay-Signature', 'invalid_signature')
        .send(body);

      expect(res.statusCode).toBe(401);
    });

    it('should handle payment.captured and duplicate webhook deliveries idempotently', async () => {
      const payload = JSON.stringify({
        event: 'payment.captured',
        payload: {
          payment: {
            entity: {
              id: 'pay_wh_202',
              order_id: orderId,
              amount: 100000,
              currency: 'INR',
            },
          },
        },
      });
      const sig = signWebhook(Buffer.from(payload, 'utf8'), env.razorpayWebhookSecret);

      const res1 = await request(app)
        .post('/api/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Razorpay-Signature', sig)
        .send(payload);
      expect(res1.statusCode).toBe(200);

      const res2 = await request(app)
        .post('/api/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Razorpay-Signature', sig)
        .send(payload);
      expect(res2.statusCode).toBe(200);
      expect(res2.body.duplicate).toBe(true);

      const booking = await Booking.findOne({ razorpayOrderId: orderId });
      expect(booking.status).toBe('confirmed');
      expect(booking.paymentStatus).toBe('paid');
    });

    it('should handle payment.failed webhook and restore seats once', async () => {
      const payload = JSON.stringify({
        event: 'payment.failed',
        payload: {
          payment: {
            entity: {
              id: 'pay_wh_fail',
              order_id: orderId,
              amount: 100000,
              currency: 'INR',
            },
          },
        },
      });
      const sig = signWebhook(Buffer.from(payload, 'utf8'), env.razorpayWebhookSecret);

      const res = await request(app)
        .post('/api/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Razorpay-Signature', sig)
        .send(payload);
      expect(res.statusCode).toBe(200);

      const updatedEvent = await Event.findById(upcomingEvent._id);
      expect(updatedEvent.availableSeats).toBe(10);
    });
  });
});
