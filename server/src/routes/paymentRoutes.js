const express = require('express');
const authenticate = require('../middleware/authMiddleware');
const {
  createOrder,
  verifyPayment,
  cancelOrder,
} = require('../controllers/paymentController');

const router = express.Router();

router.use(authenticate);

router.post('/create-order', createOrder);
router.post('/verify', verifyPayment);
router.post('/cancel-order', cancelOrder);

module.exports = router;
