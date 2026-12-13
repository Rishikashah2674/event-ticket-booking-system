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

const router = express.Router();

router.get('/', listEvents);
router.post('/', authenticate, authorizeRoles('admin'), createEvent);
router.put('/:id', authenticate, authorizeRoles('admin'), updateEvent);
router.delete('/:id', authenticate, authorizeRoles('admin'), deleteEvent);
router.patch('/:id/seats', authenticate, authorizeRoles('admin'), addSeats);

module.exports = router;
