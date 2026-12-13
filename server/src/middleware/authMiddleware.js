const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');

const sendUnauthorized = (res, message = 'Authentication required') =>
  res.status(401).json({
    success: false,
    message,
  });

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return sendUnauthorized(res, 'Authorization token missing or invalid');
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      return sendUnauthorized(res, 'Authorization token missing or invalid');
    }

    const decoded = jwt.verify(token, env.jwtSecret);
    if (!decoded || !decoded.id) {
      return sendUnauthorized(res, 'Invalid authentication token');
    }

    const user = await User.findById(decoded.id).select('_id name email role');
    if (!user) {
      return sendUnauthorized(res, 'User no longer exists');
    }

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
    };

    return next();
  } catch (error) {
    return sendUnauthorized(res, 'Invalid or expired authentication token');
  }
};

module.exports = authenticate;
