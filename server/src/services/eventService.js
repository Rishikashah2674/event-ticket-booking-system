const mongoose = require('mongoose');
const Event = require('../models/Event');
const AppError = require('../utils/AppError');

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const formatEventResponse = (event) => ({
  id: event._id.toString(),
  name: event.name,
  eventCode: event.eventCode,
  description: event.description,
  category: event.category,
  venue: event.venue,
  date: event.date,
  price: event.price,
  totalSeats: event.totalSeats,
  availableSeats: event.availableSeats,
  createdAt: event.createdAt,
  updatedAt: event.updatedAt,
});

const validateObjectId = (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid event ID format', 400);
  }
};

const createEvent = async (eventData) => {
  const existing = await Event.findOne({ eventCode: eventData.eventCode });
  if (existing) {
    throw new AppError('Event with this eventCode already exists', 409);
  }

  try {
    const event = await Event.create({
      ...eventData,
      availableSeats: eventData.totalSeats,
    });
    return formatEventResponse(event);
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError('Event with this eventCode already exists', 409);
    }
    throw error;
  }
};

const listUpcomingEvents = async (filters = {}) => {
  const now = new Date();
  const query = { date: { $gte: now } };

  if (filters.search) {
    const regex = new RegExp(escapeRegex(filters.search), 'i');
    query.$or = [{ name: regex }, { venue: regex }, { category: regex }];
  }

  if (filters.category) {
    query.category = new RegExp(`^${escapeRegex(filters.category)}$`, 'i');
  }

  if (filters.venue) {
    query.venue = new RegExp(escapeRegex(filters.venue), 'i');
  }

  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    query.price = {};
    if (filters.minPrice !== undefined) query.price.$gte = filters.minPrice;
    if (filters.maxPrice !== undefined) query.price.$lte = filters.maxPrice;
  }

  if (filters.date) {
    const dayStart = new Date(filters.date);
    dayStart.setUTCHours(0, 0, 0, 0);
    const dayEnd = new Date(filters.date);
    dayEnd.setUTCHours(23, 59, 59, 999);
    query.date = {
      $gte: dayStart > now ? dayStart : now,
      $lte: dayEnd,
    };
  }

  const events = await Event.find(query).sort({ date: 1 });
  return events.map(formatEventResponse);
};

const updateEvent = async (id, updateData) => {
  validateObjectId(id);

  const event = await Event.findById(id);
  if (!event) {
    throw new AppError('Event not found', 404);
  }

  if (updateData.eventCode && updateData.eventCode !== event.eventCode) {
    const duplicate = await Event.findOne({ eventCode: updateData.eventCode });
    if (duplicate) {
      throw new AppError('Event with this eventCode already exists', 409);
    }
  }

  const bookedSeats = event.totalSeats - event.availableSeats;
  if (updateData.totalSeats !== undefined) {
    if (updateData.totalSeats < bookedSeats) {
      throw new AppError(
        `Total seats cannot be less than already booked seats (${bookedSeats})`,
        400
      );
    }
    event.totalSeats = updateData.totalSeats;
    event.availableSeats = updateData.totalSeats - bookedSeats;
  }

  const fields = ['name', 'eventCode', 'description', 'category', 'venue', 'date', 'price'];
  for (const field of fields) {
    if (updateData[field] !== undefined) {
      event[field] = updateData[field];
    }
  }

  await event.save();
  return formatEventResponse(event);
};

const deleteEvent = async (id) => {
  validateObjectId(id);

  const event = await Event.findById(id);
  if (!event) {
    throw new AppError('Event not found', 404);
  }

  const hasBookedSeats = event.availableSeats < event.totalSeats;
  let hasBookingRecords = false;
  if (mongoose.models.Booking) {
    const count = await mongoose.models.Booking.countDocuments({ event: event._id });
    hasBookingRecords = count > 0;
  }

  if (hasBookedSeats || hasBookingRecords) {
    throw new AppError('Cannot delete event with existing bookings', 409);
  }

  await Event.deleteOne({ _id: event._id });
};

const addSeatsToEvent = async (id, additionalSeats) => {
  validateObjectId(id);

  const event = await Event.findByIdAndUpdate(
    id,
    { $inc: { totalSeats: additionalSeats, availableSeats: additionalSeats } },
    { new: true, runValidators: true }
  );

  if (!event) {
    throw new AppError('Event not found', 404);
  }

  return formatEventResponse(event);
};

module.exports = {
  createEvent,
  listUpcomingEvents,
  updateEvent,
  deleteEvent,
  addSeatsToEvent,
};
