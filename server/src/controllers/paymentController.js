const {
  validateCreateOrderInput,
  validateVerifyPaymentInput,
  validateCancelOrderInput,
} = require('../validators/paymentValidator');
const paymentService = require('../services/paymentService');

const handleControllerError = (res, error) => {
  const statusCode = error.statusCode || 500;
  const message = statusCode === 500 ? 'Internal server error' : error.message;
  return res.status(statusCode).json({
    success: false,
    message,
  });
};

const createOrder = async (req, res) => {
  try {
    const validation = validateCreateOrderInput(req.body);
    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        message: validation.errors[0],
        errors: validation.errors,
      });
    }

    const order = await paymentService.createOrder(req.user.id, validation.data);
    return res.status(201).json({
      success: true,
      message: 'Razorpay order created successfully',
      data: order,
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

const verifyPayment = async (req, res) => {
  try {
    const validation = validateVerifyPaymentInput(req.body);
    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        message: validation.errors[0],
        errors: validation.errors,
      });
    }

    const booking = await paymentService.verifyPayment(req.user.id, validation.data);
    return res.status(200).json({
      success: true,
      message: 'Payment verified and booking confirmed',
      data: { booking },
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

const cancelOrder = async (req, res) => {
  try {
    const validation = validateCancelOrderInput(req.body);
    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        message: validation.errors[0],
        errors: validation.errors,
      });
    }

    const result = await paymentService.cancelPendingOrder(req.user.id, validation.data);
    return res.status(200).json({
      success: true,
      message: 'Pending order cancelled and seats released',
      data: result,
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

const webhook = async (req, res) => {
  try {
    const signature = req.headers['x-razorpay-signature'];
    const result = await paymentService.handleWebhook(req.body, signature);
    return res.status(200).json({ success: true, ...result });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

module.exports = {
  createOrder,
  verifyPayment,
  cancelOrder,
  webhook,
};
