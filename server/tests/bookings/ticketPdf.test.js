const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const app = require('../../src/app');
const env = require('../../src/config/env');
const { connectDB, disconnectDB } = require('../../src/config/db');
const User = require('../../src/models/User');
const Event = require('../../src/models/Event');
const Booking = require('../../src/models/Booking');

describe('GET /api/bookings/:id/ticket (PDF Ticket Generation)', () => {
  let ownerUser;
  let otherUser;
  let adminUser;
  let ownerToken;
  let otherToken;
  let adminToken;
  let eventDoc;

  beforeAll(async () => {
    if (process.env.NODE_ENV !== 'test') {
      throw new Error('Tests must run with NODE_ENV=test');
    }
    await connectDB();
  });

  beforeEach(async () => {
    ownerUser = await User.create({
      name: 'Ticket Owner',
      email: 'ticket.owner@example.com',
      password: 'hashedpassword123',
      role: 'user',
    });
    otherUser = await User.create({
      name: 'Other User',
      email: 'ticket.other@example.com',
      password: 'hashedpassword123',
      role: 'user',
    });
    adminUser = await User.create({
      name: 'Admin User',
      email: 'ticket.admin@example.com',
      password: 'hashedpassword123',
      role: 'admin',
    });

    ownerToken = jwt.sign(
      { id: ownerUser._id.toString(), role: ownerUser.role },
      env.jwtSecret,
      { expiresIn: env.jwtExpiresIn }
    );
    otherToken = jwt.sign(
      { id: otherUser._id.toString(), role: otherUser.role },
      env.jwtSecret,
      { expiresIn: env.jwtExpiresIn }
    );
    adminToken = jwt.sign(
      { id: adminUser._id.toString(), role: adminUser.role },
      env.jwtSecret,
      { expiresIn: env.jwtExpiresIn }
    );

    const futureDate = new Date(Date.now() + 10 * 86400000);
    eventDoc = await Event.create({
      name: 'PDF Symphony Night',
      eventCode: 'PDF-SYM-01',
      description: 'Live orchestra.',
      category: 'Music',
      venue: 'Symphony Hall, Ahmedabad',
      date: futureDate,
      price: 750,
      totalSeats: 100,
      availableSeats: 95,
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

  it('should generate a valid PDF for a confirmed paid booking with multiple unique tickets and QR IDs', async () => {
    const booking = await Booking.create({
      user: ownerUser._id,
      event: eventDoc._id,
      ticketCount: 3,
      totalPrice: 2250,
      amount: 225000,
      currency: 'INR',
      status: 'confirmed',
      paymentStatus: 'paid',
      razorpayOrderId: 'order_pdf_1',
      razorpayPaymentId: 'pay_pdf_1',
      paidAt: new Date(),
    });

    const res = await request(app)
      .get(`/api/bookings/${booking._id}/ticket`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .buffer(true)
      .parse((resObj, callback) => {
        const chunks = [];
        resObj.on('data', (c) => chunks.push(c));
        resObj.on('end', () => callback(null, Buffer.concat(chunks)));
      });

    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/pdf/);
    expect(res.body.slice(0, 5).toString('utf8')).toBe('%PDF-');

    // Verify 3 unique ticket numbers and QR IDs were persisted
    const saved = await Booking.findById(booking._id);
    expect(saved.tickets).toHaveLength(3);
    const numbers = new Set(saved.tickets.map((t) => t.ticketNumber));
    const qrIds = new Set(saved.tickets.map((t) => t.qrCodeId));
    expect(numbers.size).toBe(3);
    expect(qrIds.size).toBe(3);

    // Repeated download reuses the exact same ticket numbers and QR IDs
    await request(app)
      .get(`/api/bookings/${booking._id}/ticket`)
      .set('Authorization', `Bearer ${ownerToken}`);
    const refetched = await Booking.findById(booking._id);
    expect(refetched.tickets).toEqual(saved.tickets);
  });

  it('should reject PDF download for pending, failed, and cancelled bookings with 400', async () => {
    const statuses = [
      { status: 'pending', paymentStatus: 'pending' },
      { status: 'failed', paymentStatus: 'failed' },
      { status: 'cancelled', paymentStatus: 'paid' },
    ];

    for (const st of statuses) {
      const booking = await Booking.create({
        user: ownerUser._id,
        event: eventDoc._id,
        ticketCount: 1,
        totalPrice: 750,
        status: st.status,
        paymentStatus: st.paymentStatus,
      });

      const res = await request(app)
        .get(`/api/bookings/${booking._id}/ticket`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
    }
  });

  it('should reject unauthorized user with 403 and unauthenticated request with 401', async () => {
    const booking = await Booking.create({
      user: ownerUser._id,
      event: eventDoc._id,
      ticketCount: 1,
      totalPrice: 750,
      status: 'confirmed',
      paymentStatus: 'paid',
    });

    const unauthRes = await request(app).get(`/api/bookings/${booking._id}/ticket`);
    expect(unauthRes.statusCode).toBe(401);

    const otherRes = await request(app)
      .get(`/api/bookings/${booking._id}/ticket`)
      .set('Authorization', `Bearer ${otherToken}`);
    expect(otherRes.statusCode).toBe(403);

    // Admin is authorized
    const adminRes = await request(app)
      .get(`/api/bookings/${booking._id}/ticket`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminRes.statusCode).toBe(200);
  });
});
