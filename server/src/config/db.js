const dns = require('dns');
const mongoose = require('mongoose');
const env = require('./env');

const connectDB = async () => {
  if (!env.mongoUri) {
    throw new Error('MongoDB connection URI is not defined in environment variables.');
  }

  // On some Windows/local networks, Node's default c-ares DNS resolver fails
  // SRV lookups for mongodb+srv:// URIs with ECONNREFUSED even when system DNS works.
  // Configure public DNS resolvers only on Windows when using an SRV connection string.
  if (process.platform === 'win32' && env.mongoUri.startsWith('mongodb+srv://')) {
    dns.setServers(['1.1.1.1', '8.8.8.8']);
  }

  const conn = await mongoose.connect(env.mongoUri);
  return conn;
};

const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};

module.exports = {
  connectDB,
  disconnectDB,
};
