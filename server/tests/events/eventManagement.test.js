const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const app = require('../../src/app');
const env = require('../../src/config/env');
const { connectDB, disconnectDB } = require('../../src/config/db');
const User = require('../../src/models/User');

describe('Event Management API (/api/events)', () => {
  let adminToken;
  let userToken;

  const futureDate = (daysFromNow = 10) => {
    const d = new Date();
    d.setDate(d.getDate() + daysFromNow);
    return d.toISOString();
  };

  const pastDate = (daysAgo = 5) => {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    return d.toISOString();
  };

  const sampleEvent = (overrides = {}) => ({
    name: 'Tech Summit 2026',
    eventCode: 'TECH-2026',
    description: 'Annual technology and software engineering conference.',
    category: 'Technology',
    venue: 'Grand Convention Center',
    date: futureDate(15),
    price: 99.99,
    totalSeats: 100,
    ...overrides,
  });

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
    const adminUser = await User.create({
      name: 'Event Admin',
      email: 'event.admin@example.com',
      password: 'hashedpassword123',
      role: 'admin',
    });

    const regularUser = await User.create({
      name: 'Event User',
      email: 'event.user@example.com',
      password: 'hashedpassword123',
      role: 'user',
    });

    adminToken = jwt.sign(
      { id: adminUser._id.toString(), role: adminUser.role },
      env.jwtSecret,
      { expiresIn: env.jwtExpiresIn }
    );

    userToken = jwt.sign(
      { id: regularUser._id.toString(), role: regularUser.role },
      env.jwtSecret,
      { expiresIn: env.jwtExpiresIn }
    );
  });

  afterEach(async () => {
    if (mongoose.connection.readyState === 1 && mongoose.connection.db) {
      await mongoose.connection.db.collection('events').deleteMany({});
      await mongoose.connection.db.collection('users').deleteMany({});
    }
  });

  afterAll(async () => {
    await disconnectDB();
  });

  describe('1. POST /api/events (Create Event)', () => {
    it('should allow admin to create a new event and initialize availableSeats = totalSeats', async () => {
      const payload = sampleEvent();
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      expect(res.statusCode).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toBe('Event created successfully');
      expect(res.body.data.event).toMatchObject({
        name: payload.name,
        eventCode: 'TECH-2026',
        category: payload.category,
        venue: payload.venue,
        price: payload.price,
        totalSeats: 100,
        availableSeats: 100,
      });
      expect(res.body.data.event.id).toBeDefined();
    });

    it('should reject event creation by normal user with 403', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send(sampleEvent());

      expect(res.statusCode).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('should reject unauthenticated event creation with 401', async () => {
      const res = await request(app).post('/api/events').send(sampleEvent());

      expect(res.statusCode).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should return 400 when required fields are missing or invalid', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: '', price: -10, totalSeats: 0 });

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should return 400 when event date is in the past', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(sampleEvent({ date: pastDate(3) }));

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/future/i);
    });

    it('should return 409 when eventCode already exists', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(sampleEvent({ eventCode: 'DUP-101' }));

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(sampleEvent({ eventCode: 'dup-101' }));

      expect(res.statusCode).toBe(409);
      expect(res.body.success).toBe(false);
    });
  });

  describe('2. GET /api/events (List Upcoming Events)', () => {
    it('should publicly list upcoming events and exclude past events', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(sampleEvent({ name: 'Upcoming Jazz Night', eventCode: 'JAZZ-01', date: futureDate(5) }));

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(sampleEvent({ name: 'Later Rock Concert', eventCode: 'ROCK-02', date: futureDate(20) }));

      // Insert a past event directly into DB to test exclusion
      await mongoose.connection.db.collection('events').insertOne({
        name: 'Past Expo',
        eventCode: 'PAST-99',
        description: 'Already happened',
        category: 'Expo',
        venue: 'Old Hall',
        date: new Date(pastDate(2)),
        price: 25,
        totalSeats: 50,
        availableSeats: 50,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const res = await request(app).get('/api/events');

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.count).toBe(2);
      expect(res.body.data.events.map((e) => e.name)).toEqual([
        'Upcoming Jazz Night',
        'Later Rock Concert',
      ]);
      expect(res.body.data.events[0].__v).toBeUndefined();
    });
  });

  describe('3. GET /api/events (Search and Filter)', () => {
    beforeEach(async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(
          sampleEvent({
            name: 'AI Developers Summit',
            eventCode: 'AI-101',
            category: 'Technology',
            venue: 'Silicon Hall',
            date: futureDate(7),
            price: 150,
          })
        );

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(
          sampleEvent({
            name: 'Acoustic Indie Night',
            eventCode: 'MUS-202',
            category: 'Music',
            venue: 'Downtown Theater',
            date: futureDate(14),
            price: 45,
          })
        );
    });

    it('should search events by name, venue, or category', async () => {
      const byName = await request(app).get('/api/events?search=Acoustic');
      expect(byName.statusCode).toBe(200);
      expect(byName.body.count).toBe(1);
      expect(byName.body.data.events[0].eventCode).toBe('MUS-202');

      const byVenue = await request(app).get('/api/events?search=Silicon');
      expect(byVenue.statusCode).toBe(200);
      expect(byVenue.body.count).toBe(1);
      expect(byVenue.body.data.events[0].eventCode).toBe('AI-101');
    });

    it('should filter events by category, price range, and date', async () => {
      const targetDate = futureDate(14).slice(0, 10);
      const res = await request(app).get(
        `/api/events?category=Music&minPrice=20&maxPrice=60&date=${targetDate}`
      );

      expect(res.statusCode).toBe(200);
      expect(res.body.count).toBe(1);
      expect(res.body.data.events[0].eventCode).toBe('MUS-202');
    });

    it('should return empty array when no events match filters', async () => {
      const res = await request(app).get('/api/events?search=NonExistentEventXYZ');

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.count).toBe(0);
      expect(res.body.data.events).toEqual([]);
    });

    it('should return 400 for invalid query parameters', async () => {
      const res = await request(app).get('/api/events?minPrice=200&maxPrice=50');

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('4. PUT /api/events/:id (Update Event)', () => {
    let eventId;

    beforeEach(async () => {
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(sampleEvent({ totalSeats: 50 }));
      eventId = created.body.data.event.id;
    });

    it('should allow admin to update event details and recalculate availableSeats', async () => {
      const res = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Updated Tech Summit', totalSeats: 80, price: 120 });

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.event.name).toBe('Updated Tech Summit');
      expect(res.body.data.event.totalSeats).toBe(80);
      expect(res.body.data.event.availableSeats).toBe(80);
      expect(res.body.data.event.price).toBe(120);
    });

    it('should prevent reducing totalSeats below already booked seats', async () => {
      // Simulate 10 booked seats
      await mongoose.connection.db
        .collection('events')
        .updateOne(
          { _id: new mongoose.Types.ObjectId(eventId) },
          { $set: { availableSeats: 40 } }
        );

      const res = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ totalSeats: 5 });

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/booked/i);
    });

    it('should reject updating an event to a past date with 400', async () => {
      const res = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ date: pastDate(2) });

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/future/i);
    });

    it('should return 400 for invalid event ID and 404 for missing event', async () => {
      const invalidRes = await request(app)
        .put('/api/events/not-a-valid-id')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Test' });
      expect(invalidRes.statusCode).toBe(400);

      const missingId = new mongoose.Types.ObjectId().toString();
      const missingRes = await request(app)
        .put(`/api/events/${missingId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Test' });
      expect(missingRes.statusCode).toBe(404);
    });

    it('should reject non-admin and unauthenticated update requests', async () => {
      const userRes = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Hacked' });
      expect(userRes.statusCode).toBe(403);

      const unauthRes = await request(app)
        .put(`/api/events/${eventId}`)
        .send({ name: 'Hacked' });
      expect(unauthRes.statusCode).toBe(401);
    });
  });

  describe('5. DELETE /api/events/:id (Delete Event)', () => {
    let eventId;

    beforeEach(async () => {
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(sampleEvent({ totalSeats: 30 }));
      eventId = created.body.data.event.id;
    });

    it('should allow admin to delete an event with no bookings', async () => {
      const res = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toBe('Event deleted successfully');
    });

    it('should prevent deleting an event that has existing bookings', async () => {
      // Simulate 5 booked seats
      await mongoose.connection.db
        .collection('events')
        .updateOne(
          { _id: new mongoose.Types.ObjectId(eventId) },
          { $set: { availableSeats: 25 } }
        );

      const res = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.statusCode).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/bookings/i);
    });

    it('should return 404 for missing event and 403/401 for unauthorized users', async () => {
      const missingId = new mongoose.Types.ObjectId().toString();
      const missingRes = await request(app)
        .delete(`/api/events/${missingId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(missingRes.statusCode).toBe(404);

      const userRes = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(userRes.statusCode).toBe(403);

      const unauthRes = await request(app).delete(`/api/events/${eventId}`);
      expect(unauthRes.statusCode).toBe(401);
    });
  });

  describe('6. PATCH /api/events/:id/seats (Add Seats)', () => {
    let eventId;

    beforeEach(async () => {
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(sampleEvent({ totalSeats: 40 }));
      eventId = created.body.data.event.id;
    });

    it('should allow admin to add seats and increase both totalSeats and availableSeats', async () => {
      const res = await request(app)
        .patch(`/api/events/${eventId}/seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ additionalSeats: 25 });

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.event.totalSeats).toBe(65);
      expect(res.body.data.event.availableSeats).toBe(65);
    });

    it('should reject invalid seat quantities with 400', async () => {
      const zeroRes = await request(app)
        .patch(`/api/events/${eventId}/seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ additionalSeats: 0 });
      expect(zeroRes.statusCode).toBe(400);

      const floatRes = await request(app)
        .patch(`/api/events/${eventId}/seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ additionalSeats: 5.5 });
      expect(floatRes.statusCode).toBe(400);
    });

    it('should return 404 for missing event and 403/401 for unauthorized users', async () => {
      const missingId = new mongoose.Types.ObjectId().toString();
      const missingRes = await request(app)
        .patch(`/api/events/${missingId}/seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ additionalSeats: 10 });
      expect(missingRes.statusCode).toBe(404);

      const userRes = await request(app)
        .patch(`/api/events/${eventId}/seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ additionalSeats: 10 });
      expect(userRes.statusCode).toBe(403);

      const unauthRes = await request(app)
        .patch(`/api/events/${eventId}/seats`)
        .send({ additionalSeats: 10 });
      expect(unauthRes.statusCode).toBe(401);
    });
  });
});
