const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const app = require('../../src/app');
const env = require('../../src/config/env');
const { connectDB, disconnectDB } = require('../../src/config/db');
const User = require('../../src/models/User');

describe('POST /api/auth/google', () => {
  let verifySpy;

  beforeAll(async () => {
    if (process.env.NODE_ENV !== 'test') {
      throw new Error('Tests must run with NODE_ENV=test');
    }
    if (!env.mongoUri || env.mongoUri === process.env.MONGODB_URI) {
      throw new Error('Test database URI must be distinct from development MONGODB_URI');
    }
    process.env.GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || 'test-google-client-id';
    env.googleClientId = process.env.GOOGLE_CLIENT_ID;
    await connectDB();
  });

  beforeEach(() => {
    verifySpy = jest.spyOn(OAuth2Client.prototype, 'verifyIdToken');
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    if (mongoose.connection.readyState === 1 && mongoose.connection.db) {
      await mongoose.connection.db.collection('users').deleteMany({});
    }
  });

  afterAll(async () => {
    await disconnectDB();
  });

  it('should return 400 when Google token is missing', async () => {
    const res = await request(app).post('/api/auth/google').send({});

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('should return 401 when Google token is invalid', async () => {
    verifySpy.mockRejectedValue(new Error('Invalid token signature'));

    const res = await request(app)
      .post('/api/auth/google')
      .send({ credential: 'invalid-google-token' });

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/invalid/i);
  });

  it('should return 401 when Google email is not verified', async () => {
    verifySpy.mockResolvedValue({
      getPayload: () => ({
        sub: 'google-sub-unverified',
        email: 'unverified@example.com',
        email_verified: false,
        name: 'Unverified User',
      }),
    });

    const res = await request(app)
      .post('/api/auth/google')
      .send({ credential: 'valid-token-unverified-email' });

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/verified/i);
  });

  it('should register a new user via Google with role "user" and return a valid JWT', async () => {
    verifySpy.mockResolvedValue({
      getPayload: () => ({
        sub: 'google-sub-123',
        email: 'NewGoogleUser@Example.com',
        email_verified: true,
        name: 'Google User',
        picture: 'https://example.com/avatar.jpg',
      }),
    });

    const res = await request(app)
      .post('/api/auth/google')
      .send({ credential: 'valid-google-token', role: 'admin' });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe('Login successful');
    expect(res.body.data.user).toMatchObject({
      name: 'Google User',
      email: 'newgoogleuser@example.com',
      role: 'user',
      avatar: 'https://example.com/avatar.jpg',
    });
    expect(res.body.data.user.password).toBeUndefined();

    const decoded = jwt.verify(res.body.data.token, env.jwtSecret);
    expect(decoded.id).toBe(res.body.data.user.id);
    expect(decoded.role).toBe('user');
  });

  it('should log in an existing Google user without creating a duplicate', async () => {
    await User.create({
      name: 'Existing Google',
      email: 'existing.google@example.com',
      googleId: 'google-sub-existing',
      role: 'user',
    });

    verifySpy.mockResolvedValue({
      getPayload: () => ({
        sub: 'google-sub-existing',
        email: 'existing.google@example.com',
        email_verified: true,
        name: 'Existing Google',
      }),
    });

    const res = await request(app)
      .post('/api/auth/google')
      .send({ credential: 'valid-google-token' });

    expect(res.statusCode).toBe(200);
    expect(res.body.data.user.email).toBe('existing.google@example.com');

    const count = await User.countDocuments({ email: 'existing.google@example.com' });
    expect(count).toBe(1);
  });

  it('should safely link an existing email/password account without overwriting password', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Local User',
      email: 'local.user@example.com',
      password: 'OriginalPass123',
    });

    verifySpy.mockResolvedValue({
      getPayload: () => ({
        sub: 'google-sub-link',
        email: 'local.user@example.com',
        email_verified: true,
        name: 'Local User',
        picture: 'https://example.com/pic.png',
      }),
    });

    const googleRes = await request(app)
      .post('/api/auth/google')
      .send({ credential: 'valid-google-token' });

    expect(googleRes.statusCode).toBe(200);
    expect(googleRes.body.data.user.email).toBe('local.user@example.com');

    // Original password login must still work
    const passwordLoginRes = await request(app).post('/api/auth/login').send({
      email: 'local.user@example.com',
      password: 'OriginalPass123',
    });
    expect(passwordLoginRes.statusCode).toBe(200);
  });

  it('should prevent linking a different Google account to an already linked email', async () => {
    await User.create({
      name: 'Linked User',
      email: 'linked@example.com',
      googleId: 'google-sub-first',
      role: 'user',
    });

    verifySpy.mockResolvedValue({
      getPayload: () => ({
        sub: 'google-sub-different',
        email: 'linked@example.com',
        email_verified: true,
        name: 'Linked User',
      }),
    });

    const res = await request(app)
      .post('/api/auth/google')
      .send({ credential: 'valid-google-token' });

    expect(res.statusCode).toBe(409);
    expect(res.body.success).toBe(false);
  });
});
