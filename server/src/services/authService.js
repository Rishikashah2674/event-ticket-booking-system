const bcrypt = require('bcrypt');
const User = require('../models/User');

const SALT_ROUNDS = 10;

class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
  }
}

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

    return {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
    };
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError('User with this email already exists', 409);
    }
    throw error;
  }
};

module.exports = {
  registerUser,
  AppError,
};
