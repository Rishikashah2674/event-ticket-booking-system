const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 5000,
  mongoUri:
    process.env.NODE_ENV === 'test'
      ? process.env.MONGODB_URI_TEST || 'mongodb://localhost:27017/event_ticket_booking_test'
      : process.env.MONGODB_URI || 'mongodb://localhost:27017/event_ticket_booking',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
};

module.exports = env;
