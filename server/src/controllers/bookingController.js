const { validateCreateBookingInput } = require('../validators/bookingValidator');
const bookingService = require('../services/bookingService');
const ticketPdfService = require('../services/ticketPdfService');

const handleControllerError = (res, error) => {
  const statusCode = error.statusCode || 500;
  const message = statusCode === 500 ? 'Internal server error' : error.message;
  return res.status(statusCode).json({
    success: false,
    message,
  });
};

const createBooking = async (req, res) => {
  try {
    const payload = {
      ...req.body,
      eventId: req.params.id || req.body.eventId,
    };
    const validation = validateCreateBookingInput(payload);
    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        message: validation.errors[0],
        errors: validation.errors,
      });
    }

    const booking = await bookingService.createBooking(req.user.id, validation.data);
    return res.status(201).json({
      success: true,
      message: 'Booking created successfully',
      data: { booking },
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

const getMyBookings = async (req, res) => {
  try {
    const bookings = await bookingService.getUserBookings(req.user.id);
    return res.status(200).json({
      success: true,
      count: bookings.length,
      data: { bookings },
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

const cancelBooking = async (req, res) => {
  try {
    const booking = await bookingService.cancelBooking(req.user.id, req.params.id);
    return res.status(200).json({
      success: true,
      message: 'Booking cancelled successfully',
      data: { booking },
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

const downloadTicket = async (req, res) => {
  try {
    const pdfBuffer = await ticketPdfService.generateTicketPdfBuffer(
      req.params.id,
      req.user
    );
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="eventpass-tickets-${req.params.id}.pdf"`
    );
    return res.status(200).send(pdfBuffer);
  } catch (error) {
    return handleControllerError(res, error);
  }
};

module.exports = {
  createBooking,
  getMyBookings,
  cancelBooking,
  downloadTicket,
};
