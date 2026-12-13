const express = require('express');
const authenticate = require('../middleware/authMiddleware');
const {
  createBooking,
  getMyBookings,
  cancelBooking,
  downloadTicket,
} = require('../controllers/bookingController');

const router = express.Router();

router.use(authenticate);

router.post('/', createBooking);
router.get('/my-bookings', getMyBookings);
router.get('/me', getMyBookings);
router.get('/:id/ticket', downloadTicket);
router.patch('/:id/cancel', cancelBooking);
router.post('/:id/cancel', cancelBooking);

module.exports = router;
