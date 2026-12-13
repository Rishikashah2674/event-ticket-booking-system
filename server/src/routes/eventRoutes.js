const express = require('express');
const authenticate = require('../middleware/authMiddleware');
const authorizeRoles = require('../middleware/authorizeRoles');
const {
  createEvent,
  listEvents,
  updateEvent,
  deleteEvent,
  addSeats,
} = require('../controllers/eventController');
const { createBooking } = require('../controllers/bookingController');

const router = express.Router();

router.get('/', listEvents);
router.get('/search', listEvents);
router.post('/', authenticate, authorizeRoles('admin'), createEvent);
router.post('/:id/book', authenticate, createBooking);
router.put('/:id', authenticate, authorizeRoles('admin'), updateEvent);
router.delete('/:id', authenticate, authorizeRoles('admin'), deleteEvent);
router.patch('/:id/seats', authenticate, authorizeRoles('admin'), addSeats);
router.post('/:id/add-seats', authenticate, authorizeRoles('admin'), addSeats);

module.exports = router;
