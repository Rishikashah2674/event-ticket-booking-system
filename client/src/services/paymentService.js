import api from './api';

export const createRazorpayOrder = async (payload) => {
  const response = await api.post('/payments/create-order', payload);
  return response.data;
};

export const verifyRazorpayPayment = async (payload) => {
  const response = await api.post('/payments/verify', payload);
  return response.data;
};

export const cancelRazorpayOrder = async (razorpayOrderId) => {
  const response = await api.post('/payments/cancel-order', {
    razorpay_order_id: razorpayOrderId,
  });
  return response.data;
};
