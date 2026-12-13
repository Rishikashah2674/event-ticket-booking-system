const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Event = require('../models/Event');
const AppError = require('../utils/AppError');

const formatBookingResponse = (booking) => {
  const isPopulatedEvent =
    booking.event && typeof booking.event === 'object' && booking.event.name;

  const eventObj = isPopulatedEvent
    ? {
        id: booking.event._id.toString(),
        name: booking.event.name,
        eventCode: booking.event.eventCode,
        category: booking.event.category,
        venue: booking.event.venue,
        date: booking.event.date,
        price: booking.event.price,
      }
    : booking.event.toString();

  return {
    id: booking._id.toString(),
    user: booking.user.toString(),
    event: eventObj,
    ticketCount: booking.ticketCount,
    totalPrice: booking.totalPrice,
    bookingDate: booking.bookingDate,
    status: booking.status,
    paymentStatus: booking.paymentStatus || 'paid',
    ...(booking.amount !== undefined ? { amount: booking.amount } : {}),
    currency: booking.currency || 'INR',
    ...(booking.razorpayOrderId ? { razorpayOrderId: booking.razorpayOrderId } : {}),
    ...(booking.paidAt ? { paidAt: booking.paidAt } : {}),
    createdAt: booking.createdAt,
    updatedAt: booking.updatedAt,
  };
};

const createBooking = async (userId, { eventId, ticketCount }) => {
  const eventExists = await Event.findById(eventId);
  if (!eventExists) {
    throw new AppError('Event not found', 404);
  }

  if (new Date(eventExists.date) <= new Date()) {
    throw new AppError('Cannot book tickets for a past event', 400);
  }

  // Atomic conditional decrement prevents overbooking under concurrent requests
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

  try {
    const booking = await Booking.create({
      user: userId,
      event: eventId,
      ticketCount,
      totalPrice,
      status: 'confirmed',
    });

    return formatBookingResponse(booking);
  } catch (error) {
    // Roll back seat reservation if booking creation fails
    await Event.findByIdAndUpdate(eventId, {
      $inc: { availableSeats: ticketCount },
    });
    throw error;
  }
};

const getUserBookings = async (userId) => {
  const bookings = await Booking.find({ user: userId })
    .populate('event', 'name eventCode category venue date price')
    .sort({ createdAt: -1 });

  return bookings.map(formatBookingResponse);
};

const cancelBooking = async (userId, bookingId) => {
  if (!mongoose.Types.ObjectId.isValid(bookingId)) {
    throw new AppError('Invalid booking ID format', 400);
  }

  const booking = await Booking.findById(bookingId).populate('event', 'date');
  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  if (booking.user.toString() !== userId) {
    throw new AppError('You are not authorized to cancel this booking', 403);
  }

  if (booking.status === 'cancelled') {
    throw new AppError('Booking is already cancelled', 400);
  }

  if (booking.event && new Date(booking.event.date) <= new Date()) {
    throw new AppError('Cannot cancel booking after the event has started', 400);
  }

  // Atomic conditional status transition prevents duplicate seat restoration
  const cancelledBooking = await Booking.findOneAndUpdate(
    { _id: bookingId, user: userId, status: 'confirmed' },
    { $set: { status: 'cancelled' } },
    { new: true }
  );

  if (!cancelledBooking) {
    throw new AppError('Booking is already cancelled', 400);
  }

  await Event.findByIdAndUpdate(cancelledBooking.event, {
    $inc: { availableSeats: cancelledBooking.ticketCount },
  });

  return formatBookingResponse(cancelledBooking);
};

module.exports = {
  createBooking,
  getUserBookings,
  cancelBooking,
};
