const express = require('express');
const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const env = require('../../src/config/env');
const { connectDB, disconnectDB } = require('../../src/config/db');
const User = require('../../src/models/User');
const authenticate = require('../../src/middleware/authMiddleware');
const authorizeRoles = require('../../src/middleware/authorizeRoles');

const createTestApp = () => {
  const app = express();
  app.use(express.json());

  app.get('/admin-only', authenticate, authorizeRoles('admin'), (req, res) => {
    res.status(200).json({ success: true, message: 'Admin access granted' });
  });

  app.get(
    '/user-or-admin',
    authenticate,
    authorizeRoles('user', 'admin'),
    (req, res) => {
      res.status(200).json({ success: true, message: 'Access granted' });
    }
  );

  app.post('/admin-body-check', authenticate, authorizeRoles('admin'), (req, res) => {
    res.status(200).json({ success: true, message: 'Admin access granted' });
  });

  app.get('/unauthenticated', authorizeRoles('admin'), (req, res) => {
    res.status(200).json({ success: true });
  });

  return app;
};

describe('authorizeRoles middleware', () => {
  let testApp;
  let adminToken;
  let userToken;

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
    const adminUser = await User.create({
      name: 'Admin User',
      email: 'admin.role@example.com',
      password: 'hashedpassword123',
      role: 'admin',
    });

    const regularUser = await User.create({
      name: 'Regular User',
      email: 'user.role@example.com',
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
      await mongoose.connection.db.collection('users').deleteMany({});
    }
  });

  afterAll(async () => {
    await disconnectDB();
  });

  it('should allow admin to access an admin-protected route', async () => {
    const res = await request(testApp)
      .get('/admin-only')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('should return 403 when a normal user accesses an admin-protected route', async () => {
    const res = await request(testApp)
      .get('/admin-only')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.statusCode).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBeDefined();
  });

  it('should allow a user to access a user-or-admin route', async () => {
    const res = await request(testApp)
      .get('/user-or-admin')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('should return 401 for an unauthenticated request', async () => {
    const res = await request(testApp).get('/unauthenticated');

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('should not allow role supplied in request body to override verified JWT role', async () => {
    const res = await request(testApp)
      .post('/admin-body-check')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ role: 'admin' });

    expect(res.statusCode).toBe(403);
    expect(res.body.success).toBe(false);
  });
});
