const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const app = require('../../src/app');
const env = require('../../src/config/env');
const { connectDB, disconnectDB } = require('../../src/config/db');
const User = require('../../src/models/User');
const Event = require('../../src/models/Event');

describe('Booking API (/api/bookings)', () => {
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

  beforeAll(async () => {
    if (process.env.NODE_ENV !== 'test') {
      throw new Error('Tests must run with NODE_ENV=test');
    }
    if (!env.mongoUri || env.mongoUri === process.env.MONGODB_URI) {
      throw new Error('Test database URI must be distinct from development MONGODB_URI');
    }
    await connectDB();
  });

  beforeEach(async () => {
    userOne = await User.create({
      name: 'Booking User One',
      email: 'booking.one@example.com',
      password: 'hashedpassword123',
      role: 'user',
    });

    userTwo = await User.create({
      name: 'Booking User Two',
      email: 'booking.two@example.com',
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
      name: 'Rock Festival 2026',
      eventCode: 'ROCK-2026',
      description: 'Live outdoor rock music festival.',
      category: 'Music',
      venue: 'City Stadium',
      date: futureDate(12),
      price: 50,
      totalSeats: 10,
      availableSeats: 10,
    });

    pastEvent = await Event.create({
      name: 'Past Tech Meetup',
      eventCode: 'PAST-2026',
      description: 'An event that already occurred.',
      category: 'Technology',
      venue: 'Old Hall',
      date: pastDate(3),
      price: 30,
      totalSeats: 20,
      availableSeats: 20,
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

  describe('POST /api/bookings (Create Booking)', () => {
    it('should create a confirmed booking, calculate totalPrice, and reduce availableSeats', async () => {
      const res = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ eventId: upcomingEvent._id.toString(), ticketCount: 3 });

      expect(res.statusCode).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toBe('Booking created successfully');
      expect(res.body.data.booking).toMatchObject({
        user: userOne._id.toString(),
        event: upcomingEvent._id.toString(),
        ticketCount: 3,
        totalPrice: 150,
        status: 'confirmed',
      });
      expect(res.body.data.booking.id).toBeDefined();
      expect(res.body.data.booking.bookingDate).toBeDefined();

      const updatedEvent = await Event.findById(upcomingEvent._id);
      expect(updatedEvent.availableSeats).toBe(7);
    });

    it('should reject unauthenticated booking requests with 401', async () => {
      const res = await request(app)
        .post('/api/bookings')
        .send({ eventId: upcomingEvent._id.toString(), ticketCount: 2 });

      expect(res.statusCode).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should return 400 for missing or invalid eventId', async () => {
      const missingRes = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ ticketCount: 2 });
      expect(missingRes.statusCode).toBe(400);

      const invalidRes = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ eventId: 'not-a-valid-id', ticketCount: 2 });
      expect(invalidRes.statusCode).toBe(400);
    });

    it('should return 404 when event does not exist', async () => {
      const missingId = new mongoose.Types.ObjectId().toString();
      const res = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ eventId: missingId, ticketCount: 2 });

      expect(res.statusCode).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it('should return 400 for missing, zero, negative, decimal, or non-numeric ticketCount', async () => {
      const invalidCounts = [undefined, 0, -2, 1.5, 'two'];

      for (const ticketCount of invalidCounts) {
        const res = await request(app)
          .post('/api/bookings')
          .set('Authorization', `Bearer ${userOneToken}`)
          .send({ eventId: upcomingEvent._id.toString(), ticketCount });

        expect(res.statusCode).toBe(400);
        expect(res.body.success).toBe(false);
      }
    });

    it('should return 400 when insufficient seats are available', async () => {
      const res = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ eventId: upcomingEvent._id.toString(), ticketCount: 11 });

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/seats/i);
    });

    it('should return 400 when booking a past event', async () => {
      const res = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ eventId: pastEvent._id.toString(), ticketCount: 2 });

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/past|started/i);
    });

    it('should prevent overbooking under concurrent booking requests', async () => {
      const [res1, res2] = await Promise.all([
        request(app)
          .post('/api/bookings')
          .set('Authorization', `Bearer ${userOneToken}`)
          .send({ eventId: upcomingEvent._id.toString(), ticketCount: 7 }),
        request(app)
          .post('/api/bookings')
          .set('Authorization', `Bearer ${userTwoToken}`)
          .send({ eventId: upcomingEvent._id.toString(), ticketCount: 7 }),
      ]);

      const statuses = [res1.statusCode, res2.statusCode].sort();
      expect(statuses).toEqual([201, 400]);

      const updatedEvent = await Event.findById(upcomingEvent._id);
      expect(updatedEvent.availableSeats).toBe(3);
    });
  });

  describe('GET /api/bookings/my-bookings (View My Bookings)', () => {
    it('should return only the authenticated user bookings with populated event details sorted newest first', async () => {
      await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ eventId: upcomingEvent._id.toString(), ticketCount: 1 });

      await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ eventId: upcomingEvent._id.toString(), ticketCount: 2 });

      await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${userTwoToken}`)
        .send({ eventId: upcomingEvent._id.toString(), ticketCount: 1 });

      const res = await request(app)
        .get(`/api/bookings/my-bookings?userId=${userTwo._id.toString()}`)
        .set('Authorization', `Bearer ${userOneToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.count).toBe(2);
      expect(res.body.data.bookings).toHaveLength(2);
      // Newest first (ticketCount: 2 then ticketCount: 1)
      expect(res.body.data.bookings[0].ticketCount).toBe(2);
      expect(res.body.data.bookings[1].ticketCount).toBe(1);
      expect(res.body.data.bookings[0].event).toMatchObject({
        name: 'Rock Festival 2026',
        eventCode: 'ROCK-2026',
        venue: 'City Stadium',
      });
    });

    it('should return an empty list when the user has no bookings', async () => {
      const res = await request(app)
        .get('/api/bookings/my-bookings')
        .set('Authorization', `Bearer ${userOneToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.count).toBe(0);
      expect(res.body.data.bookings).toEqual([]);
    });

    it('should reject unauthenticated requests with 401', async () => {
      const res = await request(app).get('/api/bookings/my-bookings');

      expect(res.statusCode).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe('PATCH /api/bookings/:id/cancel (Cancel Booking)', () => {
    let bookingId;

    beforeEach(async () => {
      const created = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ eventId: upcomingEvent._id.toString(), ticketCount: 4 });
      bookingId = created.body.data.booking.id;
    });

    it('should allow owner to cancel booking and restore availableSeats', async () => {
      const res = await request(app)
        .patch(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userOneToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toBe('Booking cancelled successfully');
      expect(res.body.data.booking.status).toBe('cancelled');

      const updatedEvent = await Event.findById(upcomingEvent._id);
      expect(updatedEvent.availableSeats).toBe(10);
    });

    it('should forbid another user from cancelling the booking with 403', async () => {
      const res = await request(app)
        .patch(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userTwoToken}`);

      expect(res.statusCode).toBe(403);
      expect(res.body.success).toBe(false);

      const updatedEvent = await Event.findById(upcomingEvent._id);
      expect(updatedEvent.availableSeats).toBe(6);
    });

    it('should return 400 for invalid booking ID and 404 for missing booking', async () => {
      const invalidRes = await request(app)
        .patch('/api/bookings/invalid-id/cancel')
        .set('Authorization', `Bearer ${userOneToken}`);
      expect(invalidRes.statusCode).toBe(400);

      const missingId = new mongoose.Types.ObjectId().toString();
      const missingRes = await request(app)
        .patch(`/api/bookings/${missingId}/cancel`)
        .set('Authorization', `Bearer ${userOneToken}`);
      expect(missingRes.statusCode).toBe(404);
    });

    it('should reject cancelling an already cancelled booking with 400', async () => {
      await request(app)
        .patch(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userOneToken}`);

      const secondRes = await request(app)
        .patch(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userOneToken}`);

      expect(secondRes.statusCode).toBe(400);
      expect(secondRes.body.success).toBe(false);
      expect(secondRes.body.message).toMatch(/already cancelled/i);
    });

    it('should reject cancellation after the event has started', async () => {
      await Event.findByIdAndUpdate(upcomingEvent._id, { date: pastDate(1) });

      const res = await request(app)
        .patch(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userOneToken}`);

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/started|past/i);
    });

    it('should prevent duplicate seat restoration under simultaneous cancellation requests', async () => {
      const [res1, res2] = await Promise.all([
        request(app)
          .patch(`/api/bookings/${bookingId}/cancel`)
          .set('Authorization', `Bearer ${userOneToken}`),
        request(app)
          .patch(`/api/bookings/${bookingId}/cancel`)
          .set('Authorization', `Bearer ${userOneToken}`),
      ]);

      const statuses = [res1.statusCode, res2.statusCode].sort();
      expect(statuses).toEqual([200, 400]);

      const updatedEvent = await Event.findById(upcomingEvent._id);
      expect(updatedEvent.availableSeats).toBe(10);
    });
  });
});
