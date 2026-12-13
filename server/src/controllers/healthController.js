const getHealthStatus = (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Event Ticket Booking API is running',
  });
};

module.exports = {
  getHealthStatus,
};
