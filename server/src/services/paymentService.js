const crypto = require('crypto');
const Razorpay = require('razorpay');
const Booking = require('../models/Booking');
const Event = require('../models/Event');
const env = require('../config/env');
const AppError = require('../utils/AppError');

const PENDING_ORDER_TTL_MS = 15 * 60 * 1000;

const getRazorpayClient = () => {
  if (!env.razorpayKeyId || !env.razorpayKeySecret) {
    throw new AppError('Razorpay credentials are not configured', 500);
  }
  return new Razorpay({
    key_id: env.razorpayKeyId,
    key_secret: env.razorpayKeySecret,
  });
};

const verifyTimingSafeSignature = (expectedHex, receivedHex) => {
  if (typeof expectedHex !== 'string' || typeof receivedHex !== 'string') return false;
  if (expectedHex.length !== receivedHex.length || expectedHex.length === 0) return false;
  try {
    const expectedBuf = Buffer.from(expectedHex, 'hex');
    const receivedBuf = Buffer.from(receivedHex, 'hex');
    if (expectedBuf.length !== receivedBuf.length || expectedBuf.length === 0) return false;
    return crypto.timingSafeEqual(expectedBuf, receivedBuf);
  } catch {
    return false;
  }
};

const releaseExpiredPendingBookings = async (eventId = null) => {
  const filter = {
    status: 'pending',
    paymentStatus: 'pending',
    expiresAt: { $lte: new Date() },
  };
  if (eventId) {
    filter.event = eventId;
  }

  const expired = await Booking.find(filter).select('_id');
  for (const item of expired) {
    const updated = await Booking.findOneAndUpdate(
      { _id: item._id, status: 'pending', paymentStatus: 'pending' },
      { $set: { status: 'failed', paymentStatus: 'failed', expiresAt: null } },
      { new: true }
    );
    if (updated) {
      await Event.findByIdAndUpdate(updated.event, {
        $inc: { availableSeats: updated.ticketCount },
      });
    }
  }
};

const createOrder = async (userId, { eventId, ticketCount }) => {
  await releaseExpiredPendingBookings(eventId);

  const eventExists = await Event.findById(eventId);
  if (!eventExists) {
    throw new AppError('Event not found', 404);
  }

  if (new Date(eventExists.date) <= new Date()) {
    throw new AppError('Cannot book tickets for a past event', 400);
  }

  const updatedEvent = await Event.findOneAndUpdate(
    {
      _id: eventId,
      date: { $gt: new Date() },
      availableSeats: { $gte: ticketCount },
    },
    { $inc: { availableSeats: -ticketCount } },
    { new: true }
  );

  if (!updatedEvent) {
    throw new AppError('Insufficient available seats for this event', 400);
  }

  const totalPrice = Number((updatedEvent.price * ticketCount).toFixed(2));
  const amount = Math.round(totalPrice * 100);
  const currency = 'INR';

  const razorpay = getRazorpayClient();
  let order;
  try {
    order = await razorpay.orders.create({
      amount,
      currency,
      receipt: `ep_${Date.now()}_${userId.slice(-6)}`,
      notes: {
        eventId: updatedEvent._id.toString(),
        userId: userId.toString(),
        ticketCount: String(ticketCount),
      },
    });
  } catch (err) {
    await Event.findByIdAndUpdate(eventId, { $inc: { availableSeats: ticketCount } });
    throw new AppError(err.message || 'Failed to create Razorpay order', 502);
  }

  try {
    const booking = await Booking.create({
      user: userId,
      event: eventId,
      ticketCount,
      totalPrice,
      amount,
      currency,
      razorpayOrderId: order.id,
      status: 'pending',
      paymentStatus: 'pending',
      expiresAt: new Date(Date.now() + PENDING_ORDER_TTL_MS),
    });

    return {
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: env.razorpayKeyId,
      bookingId: booking._id.toString(),
    };
  } catch (err) {
    await Event.findByIdAndUpdate(eventId, { $inc: { availableSeats: ticketCount } });
    throw err;
  }
};

const verifyPayment = async (
  userId,
  { razorpay_order_id, razorpay_payment_id, razorpay_signature }
) => {
  const booking = await Booking.findOne({ razorpayOrderId: razorpay_order_id });
  if (!booking) {
    throw new AppError('Payment order not found', 404);
  }

  if (booking.user.toString() !== userId) {
    throw new AppError('You are not authorized to verify this payment', 403);
  }

  if (booking.paymentStatus === 'paid' || booking.status === 'confirmed') {
    throw new AppError('Payment has already been verified', 409);
  }

  if (booking.status === 'failed' || booking.paymentStatus === 'failed') {
    throw new AppError('This payment order has expired or failed', 400);
  }

  if (!env.razorpayKeySecret) {
    throw new AppError('Razorpay key secret is not configured', 500);
  }

  // Always use the order ID stored in our database, never an untrusted input
  const expectedSignature = crypto
    .createHmac('sha256', env.razorpayKeySecret)
    .update(`${booking.razorpayOrderId}|${razorpay_payment_id}`)
    .digest('hex');

  if (!verifyTimingSafeSignature(expectedSignature, razorpay_signature)) {
    throw new AppError('Invalid payment signature', 400);
  }

  const razorpay = getRazorpayClient();
  const payment = await razorpay.payments.fetch(razorpay_payment_id);
  if (
    !payment ||
    (payment.order_id && payment.order_id !== booking.razorpayOrderId) ||
    payment.amount !== booking.amount ||
    payment.currency !== booking.currency ||
    !['captured', 'authorized'].includes(payment.status)
  ) {
    throw new AppError('Payment details could not be verified', 400);
  }

  const confirmedBooking = await Booking.findOneAndUpdate(
    { _id: booking._id, paymentStatus: 'pending', status: 'pending' },
    {
      $set: {
        paymentStatus: 'paid',
        status: 'confirmed',
        razorpayPaymentId: razorpay_payment_id,
        paidAt: new Date(),
        expiresAt: null,
      },
    },
    { new: true }
  ).populate('event', 'name eventCode category venue date price');

  if (!confirmedBooking) {
    throw new AppError('Payment has already been verified', 409);
  }

  return {
    id: confirmedBooking._id.toString(),
    status: confirmedBooking.status,
    paymentStatus: confirmedBooking.paymentStatus,
    ticketCount: confirmedBooking.ticketCount,
    totalPrice: confirmedBooking.totalPrice,
    amount: confirmedBooking.amount,
    currency: confirmedBooking.currency,
    paidAt: confirmedBooking.paidAt,
    razorpayOrderId: confirmedBooking.razorpayOrderId,
    razorpayPaymentId: confirmedBooking.razorpayPaymentId,
  };
};

const cancelPendingOrder = async (userId, { razorpay_order_id }) => {
  const booking = await Booking.findOne({ razorpayOrderId: razorpay_order_id });
  if (!booking) {
    throw new AppError('Payment order not found', 404);
  }

  if (booking.user.toString() !== userId) {
    throw new AppError('You are not authorized to cancel this order', 403);
  }

  const failedBooking = await Booking.findOneAndUpdate(
    { _id: booking._id, user: userId, status: 'pending', paymentStatus: 'pending' },
    { $set: { status: 'failed', paymentStatus: 'failed', expiresAt: null } },
    { new: true }
  );

  if (failedBooking) {
    await Event.findByIdAndUpdate(failedBooking.event, {
      $inc: { availableSeats: failedBooking.ticketCount },
    });
  }

  return {
    id: booking._id.toString(),
    status: failedBooking ? failedBooking.status : booking.status,
    paymentStatus: failedBooking ? failedBooking.paymentStatus : booking.paymentStatus,
  };
};

const handleWebhook = async (rawBody, signatureHeader) => {
  if (!env.razorpayWebhookSecret) {
    throw new AppError('Razorpay webhook secret is not configured', 500);
  }

  if (!signatureHeader || !Buffer.isBuffer(rawBody)) {
    throw new AppError('Invalid webhook signature', 401);
  }

  const expectedSignature = crypto
    .createHmac('sha256', env.razorpayWebhookSecret)
    .update(rawBody)
    .digest('hex');

  if (!verifyTimingSafeSignature(expectedSignature, signatureHeader)) {
    throw new AppError('Invalid webhook signature', 401);
  }

  const payload = JSON.parse(rawBody.toString('utf8'));
  const eventType = payload.event;
  const paymentEntity = payload?.payload?.payment?.entity;

  if (!paymentEntity?.order_id) {
    return { received: true, ignored: true };
  }

  const booking = await Booking.findOne({ razorpayOrderId: paymentEntity.order_id });
  if (!booking) {
    return { received: true, ignored: true };
  }

  if (eventType === 'payment.captured') {
    if (booking.paymentStatus === 'paid' && booking.status === 'confirmed') {
      return { received: true, duplicate: true };
    }
    if (
      paymentEntity.amount !== booking.amount ||
      paymentEntity.currency !== booking.currency
    ) {
      throw new AppError('Webhook payment amount or currency mismatch', 400);
    }

    await Booking.findOneAndUpdate(
      { _id: booking._id, paymentStatus: 'pending', status: 'pending' },
      {
        $set: {
          paymentStatus: 'paid',
          status: 'confirmed',
          razorpayPaymentId: paymentEntity.id,
          paidAt: new Date(),
          expiresAt: null,
        },
      }
    );

    return { received: true, processed: 'payment.captured' };
  }

  if (eventType === 'payment.failed') {
    const failedBooking = await Booking.findOneAndUpdate(
      { _id: booking._id, paymentStatus: 'pending', status: 'pending' },
      { $set: { status: 'failed', paymentStatus: 'failed', expiresAt: null } },
      { new: true }
    );
    if (failedBooking) {
      await Event.findByIdAndUpdate(failedBooking.event, {
        $inc: { availableSeats: failedBooking.ticketCount },
      });
    }
    return { received: true, processed: 'payment.failed' };
  }

  return { received: true, ignored: true };
};

module.exports = {
  createOrder,
  verifyPayment,
  cancelPendingOrder,
  handleWebhook,
  releaseExpiredPendingBookings,
};
