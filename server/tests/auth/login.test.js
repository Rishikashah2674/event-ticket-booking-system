const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const app = require('../../src/app');
const env = require('../../src/config/env');
const { connectDB, disconnectDB } = require('../../src/config/db');

describe('POST /api/auth/login', () => {
  const testUser = {
    name: 'Login Tester',
    email: 'login.tester@example.com',
    password: 'Password123',
  };

  let registeredUserId;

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
    const res = await request(app).post('/api/auth/register').send(testUser);
    registeredUserId = res.body.data.user.id;
  });

  afterEach(async () => {
    if (mongoose.connection.readyState === 1 && mongoose.connection.db) {
      await mongoose.connection.db.collection('users').deleteMany({});
    }
  });

  afterAll(async () => {
    await disconnectDB();
  });

  it('should login successfully and return 200 with user data and JWT token', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: testUser.email,
      password: testUser.password,
    });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe('Login successful');
    expect(res.body.data).toBeDefined();
    expect(res.body.data.user).toEqual({
      id: registeredUserId,
      name: testUser.name,
      email: testUser.email,
      role: 'user',
    });
    expect(res.body.data.user.password).toBeUndefined();
    expect(typeof res.body.data.token).toBe('string');
    expect(res.body.data.token.length).toBeGreaterThan(0);
  });

  it('should issue a valid JWT containing user id and role verifiable with JWT_SECRET', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: testUser.email,
      password: testUser.password,
    });

    const token = res.body.data.token;
    const decoded = jwt.verify(token, env.jwtSecret);

    expect(decoded.id).toBe(registeredUserId);
    expect(decoded.role).toBe('user');
  });

  it('should normalize email (trim whitespace and lowercase) during login', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: '  LOGIN.TESTER@Example.COM  ',
      password: testUser.password,
    });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe('login.tester@example.com');
  });

  it('should return 401 with generic message for incorrect password', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: testUser.email,
      password: 'WrongPassword123',
    });

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Invalid email or password');
  });

  it('should return 401 with generic message for unregistered email', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'nobody@example.com',
      password: 'Password123',
    });

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Invalid email or password');
  });

  it('should return 400 when email is missing', async () => {
    const res = await request(app).post('/api/auth/login').send({
      password: testUser.password,
    });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBeDefined();
  });

  it('should return 400 when password is missing', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: testUser.email,
    });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBeDefined();
  });

  it('should return 400 when email and password are empty', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: '   ',
      password: '',
    });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBeDefined();
  });

  it('should return 400 when email format is invalid', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'invalid-email-format',
      password: testUser.password,
    });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBeDefined();
  });
});
