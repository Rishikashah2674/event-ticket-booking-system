const express = require('express');
const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const env = require('../../src/config/env');
const { connectDB, disconnectDB } = require('../../src/config/db');
const User = require('../../src/models/User');
const authenticate = require('../../src/middleware/authMiddleware');

const createTestApp = () => {
  const app = express();
  app.use(express.json());
  app.get('/protected', authenticate, (req, res) => {
    res.status(200).json({
      success: true,
      user: req.user,
    });
  });
  return app;
};

describe('authMiddleware (authenticate)', () => {
  let testApp;
  let testUser;
  let validToken;

  beforeAll(async () => {
    if (process.env.NODE_ENV !== 'test') {
      throw new Error('Tests must run with NODE_ENV=test');
    }
    if (!env.mongoUri || env.mongoUri === process.env.MONGODB_URI) {
      throw new Error('Test database URI must be distinct from development MONGODB_URI');
    }
    await connectDB();
    testApp = createTestApp();
  });

  beforeEach(async () => {
    testUser = await User.create({
      name: 'Middleware User',
      email: 'middleware.user@example.com',
      password: 'hashedpassword123',
      role: 'user',
    });

    validToken = jwt.sign(
      { id: testUser._id.toString(), role: testUser.role },
      env.jwtSecret,
      { expiresIn: env.jwtExpiresIn }
    );
  });

  afterEach(async () => {
    if (mongoose.connection.readyState === 1 && mongoose.connection.db) {
      await mongoose.connection.db.collection('users').deleteMany({});
    }
  });

  afterAll(async () => {
    await disconnectDB();
  });

  it('should return 401 when Authorization header is missing', async () => {
    const res = await request(testApp).get('/protected');

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBeDefined();
  });

  it('should return 401 when Authorization header does not use Bearer format', async () => {
    const res = await request(testApp)
      .get('/protected')
      .set('Authorization', `Token ${validToken}`);

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('should return 401 when JWT is malformed', async () => {
    const res = await request(testApp)
      .get('/protected')
      .set('Authorization', 'Bearer not.a.valid.jwt');

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('should return 401 when JWT is expired', async () => {
    const expiredToken = jwt.sign(
      { id: testUser._id.toString(), role: testUser.role },
      env.jwtSecret,
      { expiresIn: -10 }
    );

    const res = await request(testApp)
      .get('/protected')
      .set('Authorization', `Bearer ${expiredToken}`);

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('should return 401 when JWT has an invalid signature', async () => {
    const wrongSecretToken = jwt.sign(
      { id: testUser._id.toString(), role: testUser.role },
      'wrong_secret_key',
      { expiresIn: '1h' }
    );

    const res = await request(testApp)
      .get('/protected')
      .set('Authorization', `Bearer ${wrongSecretToken}`);

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('should return 401 when the user no longer exists in the database', async () => {
    await User.deleteOne({ _id: testUser._id });

    const res = await request(testApp)
      .get('/protected')
      .set('Authorization', `Bearer ${validToken}`);

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('should populate req.user without exposing sensitive fields for a valid JWT', async () => {
    const res = await request(testApp)
      .get('/protected')
      .set('Authorization', `Bearer ${validToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.user).toEqual({
      id: testUser._id.toString(),
      name: testUser.name,
      email: testUser.email,
      role: 'user',
    });
    expect(res.body.user.password).toBeUndefined();
  });
});
