const {
  validateCreateEventInput,
  validateUpdateEventInput,
  validateEventQuery,
  validateAddSeatsInput,
} = require('../validators/eventValidator');
const eventService = require('../services/eventService');

const handleControllerError = (res, error) => {
  const statusCode = error.statusCode || 500;
  const message = statusCode === 500 ? 'Internal server error' : error.message;
  return res.status(statusCode).json({
    success: false,
    message,
  });
};

const createEvent = async (req, res) => {
  try {
    const validation = validateCreateEventInput(req.body);
    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        message: validation.errors[0],
        errors: validation.errors,
      });
    }

    const event = await eventService.createEvent(validation.data);
    return res.status(201).json({
      success: true,
      message: 'Event created successfully',
      data: { event },
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

const listEvents = async (req, res) => {
  try {
    const validation = validateEventQuery(req.query);
    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        message: validation.errors[0],
        errors: validation.errors,
      });
    }

    const events = await eventService.listUpcomingEvents(validation.filters);
    return res.status(200).json({
      success: true,
      count: events.length,
      data: { events },
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

const updateEvent = async (req, res) => {
  try {
    const validation = validateUpdateEventInput(req.body);
    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        message: validation.errors[0],
        errors: validation.errors,
      });
    }

    const event = await eventService.updateEvent(req.params.id, validation.data);
    return res.status(200).json({
      success: true,
      message: 'Event updated successfully',
      data: { event },
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

const deleteEvent = async (req, res) => {
  try {
    await eventService.deleteEvent(req.params.id);
    return res.status(200).json({
      success: true,
      message: 'Event deleted successfully',
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

const addSeats = async (req, res) => {
  try {
    const validation = validateAddSeatsInput(req.body);
    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        message: validation.errors[0],
        errors: validation.errors,
      });
    }

    const event = await eventService.addSeatsToEvent(
      req.params.id,
      validation.additionalSeats
    );
    return res.status(200).json({
      success: true,
      message: 'Seats added successfully',
      data: { event },
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

module.exports = {
  createEvent,
  listEvents,
  updateEvent,
  deleteEvent,
  addSeats,
};
