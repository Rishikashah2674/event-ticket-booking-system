const mongoose = require('mongoose');

const isNonEmptyString = (val) => typeof val === 'string' && val.trim().length > 0;

const validateCreateOrderInput = (body = {}) => {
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

const validateVerifyPaymentInput = (body = {}) => {
  const errors = [];
  if (!isNonEmptyString(body.razorpay_order_id)) {
    errors.push('razorpay_order_id is required');
  }
  if (!isNonEmptyString(body.razorpay_payment_id)) {
    errors.push('razorpay_payment_id is required');
  }
  if (!isNonEmptyString(body.razorpay_signature)) {
    errors.push('razorpay_signature is required');
  }

  return {
    isValid: errors.length === 0,
    errors,
    data: {
      razorpay_order_id: isNonEmptyString(body.razorpay_order_id)
        ? body.razorpay_order_id.trim()
        : '',
      razorpay_payment_id: isNonEmptyString(body.razorpay_payment_id)
        ? body.razorpay_payment_id.trim()
        : '',
      razorpay_signature: isNonEmptyString(body.razorpay_signature)
        ? body.razorpay_signature.trim()
        : '',
    },
  };
};

const validateCancelOrderInput = (body = {}) => {
  const errors = [];
  if (!isNonEmptyString(body.razorpay_order_id)) {
    errors.push('razorpay_order_id is required');
  }

  return {
    isValid: errors.length === 0,
    errors,
    data: {
      razorpay_order_id: isNonEmptyString(body.razorpay_order_id)
        ? body.razorpay_order_id.trim()
        : '',
    },
  };
};

module.exports = {
  validateCreateOrderInput,
  validateVerifyPaymentInput,
  validateCancelOrderInput,
};
