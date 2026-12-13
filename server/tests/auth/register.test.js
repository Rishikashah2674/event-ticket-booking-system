const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../../src/app');
const env = require('../../src/config/env');
const { connectDB, disconnectDB } = require('../../src/config/db');

describe('POST /api/auth/register', () => {
  beforeAll(async () => {
    if (process.env.NODE_ENV !== 'test') {
      throw new Error('Tests must run with NODE_ENV=test');
    }
    if (!env.mongoUri || env.mongoUri === process.env.MONGODB_URI) {
      throw new Error('Test database URI must be distinct from development MONGODB_URI');
    }
    await connectDB();
  });

  afterEach(async () => {
    if (mongoose.connection.readyState === 1 && mongoose.connection.db) {
      await mongoose.connection.db.collection('users').deleteMany({});
    }
  });

  afterAll(async () => {
    await disconnectDB();
  });

  it('should register a new user successfully with default role "user"', async () => {
    const payload = {
      name: 'John Doe',
      email: 'John@Example.com ',
      password: 'SecurePass123',
    };

    const res = await request(app).post('/api/auth/register').send(payload);

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe('User registered successfully');
    expect(res.body.data).toBeDefined();
    expect(res.body.data.user).toEqual({
      id: expect.any(String),
      name: 'John Doe',
      email: 'john@example.com',
      role: 'user',
    });
    expect(res.body.data.user.password).toBeUndefined();
  });

  it('should hash the password before storing it in the database', async () => {
    const payload = {
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'SecurePass123',
    };

    await request(app).post('/api/auth/register').send(payload);

    const savedUser = await mongoose.connection.db
      .collection('users')
      .findOne({ email: 'jane@example.com' });

    expect(savedUser).not.toBeNull();
    expect(savedUser.password).toBeDefined();
    expect(savedUser.password).not.toBe('SecurePass123');
    expect(savedUser.password.startsWith('$2')).toBe(true);
  });

  it('should ignore or reject role="admin" and assign default role "user"', async () => {
    const payload = {
      name: 'Admin Wannabe',
      email: 'wannabe@example.com',
      password: 'SecurePass123',
      role: 'admin',
    };

    const res = await request(app).post('/api/auth/register').send(payload);

    expect(res.statusCode).toBe(201);
    expect(res.body.data.user.role).toBe('user');
  });

  it('should return 400 when name is missing or empty', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: '   ',
      email: 'noname@example.com',
      password: 'SecurePass123',
    });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBeDefined();
  });

  it('should return 400 when email is missing', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'John Doe',
      password: 'SecurePass123',
    });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBeDefined();
  });

  it('should return 400 when email format is invalid', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'John Doe',
      email: 'not-an-email',
      password: 'SecurePass123',
    });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBeDefined();
  });

  it('should return 400 when password is missing', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'John Doe',
      email: 'nopass@example.com',
    });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBeDefined();
  });

  it('should return 400 when password is shorter than 8 characters', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'John Doe',
      email: 'shortpass@example.com',
      password: 'short',
    });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBeDefined();
  });

  it('should return 409 when registering with an already existing email', async () => {
    const payload = {
      name: 'John Doe',
      email: 'duplicate@example.com',
      password: 'SecurePass123',
    };

    await request(app).post('/api/auth/register').send(payload);
    const res = await request(app).post('/api/auth/register').send({
      name: 'John Two',
      email: 'DUPLICATE@example.com',
      password: 'AnotherPass123',
    });

    expect(res.statusCode).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/already exists/i);
  });
});
