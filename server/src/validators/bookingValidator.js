const mongoose = require('mongoose');

const validateCreateBookingInput = (body = {}) => {
  const errors = [];
  const { eventId, ticketCount } = body;

  if (!eventId || typeof eventId !== 'string' || !mongoose.Types.ObjectId.isValid(eventId)) {
    errors.push('A valid eventId is required');
  }

  if (!Number.isInteger(ticketCount) || ticketCount < 1) {
    errors.push('ticketCount must be a positive integer');
  }

  return {
    isValid: errors.length === 0,
    errors,
    data: { eventId, ticketCount },
  };
};

module.exports = {
  validateCreateBookingInput,
};
