const express = require('express');
const authenticate = require('../middleware/authMiddleware');
const {
  createBooking,
  getMyBookings,
  cancelBooking,
} = require('../controllers/bookingController');

const router = express.Router();

router.use(authenticate);

router.post('/', createBooking);
router.get('/my-bookings', getMyBookings);
router.patch('/:id/cancel', cancelBooking);

module.exports = router;
