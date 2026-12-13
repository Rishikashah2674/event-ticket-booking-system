const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const app = require('../../src/app');
const env = require('../../src/config/env');
const { connectDB, disconnectDB } = require('../../src/config/db');
const User = require('../../src/models/User');
const Event = require('../../src/models/Event');

describe('Assessment Required Endpoints Compatibility', () => {
  let adminUser;
  let userOne;
  let userTwo;
  let adminToken;
  let userOneToken;
  let userTwoToken;
  let upcomingEvent;
  let pastEvent;

  beforeAll(async () => {
    if (process.env.NODE_ENV !== 'test') {
      throw new Error('Tests must run with NODE_ENV=test');
    }
    await connectDB();
  });

  beforeEach(async () => {
    adminUser = await User.create({
      name: 'Compat Admin',
      email: 'compat.admin@example.com',
      password: 'hashedpassword123',
      role: 'admin',
    });
    userOne = await User.create({
      name: 'Compat User 1',
      email: 'compat.u1@example.com',
      password: 'hashedpassword123',
      role: 'user',
    });
    userTwo = await User.create({
      name: 'Compat User 2',
      email: 'compat.u2@example.com',
      password: 'hashedpassword123',
      role: 'user',
    });

    adminToken = jwt.sign(
      { id: adminUser._id.toString(), role: 'admin' },
      env.jwtSecret,
      { expiresIn: env.jwtExpiresIn }
    );
    userOneToken = jwt.sign(
      { id: userOne._id.toString(), role: 'user' },
      env.jwtSecret,
      { expiresIn: env.jwtExpiresIn }
    );
    userTwoToken = jwt.sign(
      { id: userTwo._id.toString(), role: 'user' },
      env.jwtSecret,
      { expiresIn: env.jwtExpiresIn }
    );

    upcomingEvent = await Event.create({
      name: 'Assessment Jazz Gala',
      eventCode: 'COMPAT-JAZZ-01',
      description: 'Live jazz concert.',
      category: 'Music',
      venue: 'Grand Hall',
      date: new Date(Date.now() + 10 * 86400000),
      price: 250,
      totalSeats: 20,
      availableSeats: 20,
    });

    pastEvent = await Event.create({
      name: 'Past Gala',
      eventCode: 'COMPAT-PAST-01',
      description: 'Already started.',
      category: 'Music',
      venue: 'Old Hall',
      date: new Date(Date.now() - 2 * 86400000),
      price: 100,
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

  it('GET /api/events/search searches publicly and excludes past events', async () => {
    const res = await request(app).get('/api/events/search?search=Jazz&minPrice=100&maxPrice=300');

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.count).toBe(1);
    expect(res.body.data.events[0].eventCode).toBe('COMPAT-JAZZ-01');
  });

  it('POST /api/events/:id/add-seats enforces admin auth and increases seats', async () => {
    const unauth = await request(app)
      .post(`/api/events/${upcomingEvent._id}/add-seats`)
      .send({ additionalSeats: 5 });
    expect(unauth.statusCode).toBe(401);

    const nonAdmin = await request(app)
      .post(`/api/events/${upcomingEvent._id}/add-seats`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ additionalSeats: 5 });
    expect(nonAdmin.statusCode).toBe(403);

    const adminRes = await request(app)
      .post(`/api/events/${upcomingEvent._id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ additionalSeats: 10 });
    expect(adminRes.statusCode).toBe(200);
    expect(adminRes.body.data.event.totalSeats).toBe(30);
    expect(adminRes.body.data.event.availableSeats).toBe(30);
  });

  it('POST /api/events/:id/book books tickets, validates ticketCount, and rejects past events', async () => {
    const unauth = await request(app)
      .post(`/api/events/${upcomingEvent._id}/book`)
      .send({ ticketCount: 2 });
    expect(unauth.statusCode).toBe(401);

    const badQty = await request(app)
      .post(`/api/events/${upcomingEvent._id}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ ticketCount: 0 });
    expect(badQty.statusCode).toBe(400);

    const pastRes = await request(app)
      .post(`/api/events/${pastEvent._id}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ ticketCount: 1 });
    expect(pastRes.statusCode).toBe(400);

    const bookRes = await request(app)
      .post(`/api/events/${upcomingEvent._id}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ ticketCount: 4 });
    expect(bookRes.statusCode).toBe(201);
    expect(bookRes.body.data.booking.ticketCount).toBe(4);
    expect(bookRes.body.data.booking.totalPrice).toBe(1000);

    const updatedEvent = await Event.findById(upcomingEvent._id);
    expect(updatedEvent.availableSeats).toBe(16);
  });

  it('GET /api/bookings/me returns only logged-in user bookings', async () => {
    await request(app)
      .post(`/api/events/${upcomingEvent._id}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ ticketCount: 2 });

    await request(app)
      .post(`/api/events/${upcomingEvent._id}/book`)
      .set('Authorization', `Bearer ${userTwoToken}`)
      .send({ ticketCount: 1 });

    const unauth = await request(app).get('/api/bookings/me');
    expect(unauth.statusCode).toBe(401);

    const res = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userOneToken}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.count).toBe(1);
    expect(res.body.data.bookings[0].ticketCount).toBe(2);
  });

  it('POST /api/bookings/:id/cancel enforces ownership, prevents duplicate cancellation, and restores seats', async () => {
    const bookRes = await request(app)
      .post(`/api/events/${upcomingEvent._id}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ ticketCount: 3 });
    const bookingId = bookRes.body.data.booking.id;

    const otherCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userTwoToken}`);
    expect(otherCancel.statusCode).toBe(403);

    const ownerCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userOneToken}`);
    expect(ownerCancel.statusCode).toBe(200);
    expect(ownerCancel.body.data.booking.status).toBe('cancelled');

    const dupCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userOneToken}`);
    expect(dupCancel.statusCode).toBe(400);

    const updatedEvent = await Event.findById(upcomingEvent._id);
    expect(updatedEvent.availableSeats).toBe(20);
  });
});
