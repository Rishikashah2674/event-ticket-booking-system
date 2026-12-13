const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const env = require('../config/env');
const AppError = require('../utils/AppError');

const SALT_ROUNDS = 10;

const formatUserResponse = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  role: user.role,
  ...(user.avatar ? { avatar: user.avatar } : {}),
});

const signAuthToken = (user) => {
  if (!env.jwtSecret) {
    throw new AppError('JWT secret is not configured', 500);
  }
  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
};

const registerUser = async ({ name, email, password }) => {
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new AppError('User with this email already exists', 409);
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  try {
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role: 'user',
    });

    return formatUserResponse(user);
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError('User with this email already exists', 409);
    }
    throw error;
  }
};

const loginUser = async ({ email, password }) => {
  const user = await User.findOne({ email }).select('+password');
  if (!user || !user.password) {
    throw new AppError('Invalid email or password', 401);
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password', 401);
  }

  const token = signAuthToken(user);

  return {
    user: formatUserResponse(user),
    token,
  };
};

const authenticateWithGoogle = async (idToken) => {
  if (!env.googleClientId) {
    throw new AppError('Google Client ID is not configured', 500);
  }

  const client = new OAuth2Client(env.googleClientId);
  let payload;
  try {
    const ticket = await client.verifyIdToken({
      idToken,
      audience: env.googleClientId,
    });
    payload = ticket.getPayload();
  } catch {
    throw new AppError('Invalid Google authentication token', 401);
  }

  if (!payload || !payload.sub || !payload.email) {
    throw new AppError('Invalid Google authentication token', 401);
  }

  if (payload.email_verified !== true) {
    throw new AppError('Google email is not verified', 401);
  }

  const googleId = payload.sub;
  const email = payload.email.trim().toLowerCase();
  const name = (payload.name || email.split('@')[0]).trim();
  const avatar = payload.picture || '';

  let user = await User.findOne({ googleId });

  if (!user) {
    const existingByEmail = await User.findOne({ email });
    if (existingByEmail) {
      if (existingByEmail.googleId && existingByEmail.googleId !== googleId) {
        throw new AppError('This email is already linked to a different Google account', 409);
      }
      existingByEmail.googleId = googleId;
      if (!existingByEmail.avatar && avatar) {
        existingByEmail.avatar = avatar;
      }
      user = await existingByEmail.save();
    } else {
      user = await User.create({
        name,
        email,
        googleId,
        avatar,
        role: 'user',
      });
    }
  }

  const token = signAuthToken(user);

  return {
    user: formatUserResponse(user),
    token,
  };
};

module.exports = {
  registerUser,
  loginUser,
  authenticateWithGoogle,
  AppError,
};
