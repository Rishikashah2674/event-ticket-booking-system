const crypto = require('crypto');
const mongoose = require('mongoose');
const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');
const Booking = require('../models/Booking');
const AppError = require('../utils/AppError');

const COLORS = {
  navy: '#0B0F19',
  card: '#131A2A',
  purple: '#7C3AED',
  coral: '#F43F5E',
  textDark: '#0F172A',
  textMuted: '#475569',
  border: '#CBD5E1',
  lightBg: '#F8FAFC',
};

const formatDateTime = (dateValue) => {
  if (!dateValue) return 'TBA';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return 'TBA';
  return d.toLocaleString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

const ensureBookingTickets = async (booking) => {
  if (Array.isArray(booking.tickets) && booking.tickets.length === booking.ticketCount) {
    return booking.tickets;
  }

  const bookingSuffix = booking._id.toString().slice(-6).toUpperCase();
  const generated = Array.from({ length: booking.ticketCount }, (_, idx) => ({
    ticketNumber: `EP-${bookingSuffix}-${String(idx + 1).padStart(2, '0')}-${crypto
      .randomBytes(3)
      .toString('hex')
      .toUpperCase()}`,
    qrCodeId: crypto.randomBytes(16).toString('hex'),
  }));

  // Persist atomically only if tickets have not been generated yet
  const updated = await Booking.findOneAndUpdate(
    { _id: booking._id, 'tickets.0': { $exists: false } },
    { $set: { tickets: generated } },
    { new: true }
  );

  if (updated && Array.isArray(updated.tickets) && updated.tickets.length > 0) {
    return updated.tickets;
  }

  const refetched = await Booking.findById(booking._id).select('tickets');
  return refetched?.tickets || generated;
};

const renderTicketPage = async (doc, booking, ticket, index, totalTickets) => {
  const pageWidth = doc.page.width;
  const margin = 44;
  const contentWidth = pageWidth - margin * 2;
  const ev = booking.event || {};
  const customer = booking.user || {};

  // Header Banner (Midnight Navy with Purple & Coral accents)
  doc.rect(margin, margin, contentWidth, 96).fill(COLORS.navy);
  doc.rect(margin, margin, contentWidth, 6).fill(COLORS.coral);
  doc.rect(margin, margin + 90, contentWidth, 6).fill(COLORS.purple);

  // EventPass Logo Badge
  doc.roundedRect(margin + 20, margin + 24, 40, 40, 8).fill(COLORS.coral);
  doc
    .fillColor('#FFFFFF')
    .font('Helvetica-Bold')
    .fontSize(15)
    .text('EP', margin + 20, margin + 37, { width: 40, align: 'center' });

  doc
    .fillColor('#FFFFFF')
    .font('Helvetica-Bold')
    .fontSize(20)
    .text('EventPass', margin + 72, margin + 27);
  doc
    .fillColor('#CBD5E1')
    .font('Helvetica')
    .fontSize(10)
    .text('OFFICIAL E-TICKET', margin + 72, margin + 52);

  doc
    .fillColor('#F8FAFC')
    .font('Helvetica-Bold')
    .fontSize(11)
    .text(`TICKET ${index + 1} OF ${totalTickets}`, margin + contentWidth - 150, margin + 38, {
      width: 130,
      align: 'right',
    });

  // Main Ticket Card Body
  const bodyTop = margin + 108;
  doc
    .roundedRect(margin, bodyTop, contentWidth, 430, 10)
    .fillAndStroke(COLORS.lightBg, COLORS.border);

  // Category pill
  const categoryLabel = String(ev.category || 'EVENT').toUpperCase();
  doc.roundedRect(margin + 24, bodyTop + 22, 110, 20, 10).fill(COLORS.purple);
  doc
    .fillColor('#FFFFFF')
    .font('Helvetica-Bold')
    .fontSize(8.5)
    .text(categoryLabel, margin + 24, bodyTop + 28, { width: 110, align: 'center' });

  // Event Name
  doc
    .fillColor(COLORS.textDark)
    .font('Helvetica-Bold')
    .fontSize(20)
    .text(ev.name || 'Live Event', margin + 24, bodyTop + 54, {
      width: contentWidth - 190,
    });

  // QR Code on right side
  const qrPayload = JSON.stringify({
    ticketNumber: ticket.ticketNumber,
    qrCodeId: ticket.qrCodeId,
    bookingId: booking._id.toString(),
    eventCode: ev.eventCode || '',
  });
  const qrDataUrl = await QRCode.toDataURL(qrPayload, {
    width: 150,
    margin: 1,
    color: { dark: '#0B0F19', light: '#FFFFFF' },
  });

  const qrSize = 128;
  const qrX = margin + contentWidth - qrSize - 24;
  const qrY = bodyTop + 24;
  doc.roundedRect(qrX - 6, qrY - 6, qrSize + 12, qrSize + 12, 8).fillAndStroke('#FFFFFF', COLORS.border);
  doc.image(qrDataUrl, qrX, qrY, { width: qrSize, height: qrSize });
  doc
    .fillColor(COLORS.textMuted)
    .font('Helvetica-Bold')
    .fontSize(7.5)
    .text('SCAN AT VENUE ENTRY', qrX - 6, qrY + qrSize + 12, {
      width: qrSize + 12,
      align: 'center',
    });

  // Details Grid
  const leftColWidth = contentWidth - qrSize - 70;
  let y = bodyTop + 115;

  const drawField = (label, value, xPos, yPos, w) => {
    doc
      .fillColor(COLORS.textMuted)
      .font('Helvetica-Bold')
      .fontSize(8)
      .text(label.toUpperCase(), xPos, yPos, { width: w });
    doc
      .fillColor(COLORS.textDark)
      .font('Helvetica-Bold')
      .fontSize(11)
      .text(String(value || '—'), xPos, yPos + 12, { width: w });
  };

  drawField('Date & Time', formatDateTime(ev.date), margin + 24, y, leftColWidth);
  y += 46;
  drawField('Venue & Address', ev.venue || 'TBA', margin + 24, y, leftColWidth);
  y += 52;

  // Divider line
  doc
    .moveTo(margin + 24, y)
    .lineTo(margin + contentWidth - 24, y)
    .dash(4, { space: 4 })
    .stroke(COLORS.border)
    .undash();
  y += 18;

  const colW = (contentWidth - 48) / 2;
  drawField('Attendee / Customer', customer.name || 'Guest', margin + 24, y, colW);
  drawField('Ticket Number', ticket.ticketNumber, margin + 24 + colW, y, colW);
  y += 46;

  drawField('Booking ID', booking._id.toString(), margin + 24, y, colW);
  drawField('Number of Tickets', `${totalTickets}`, margin + 24 + colW, y, colW);
  y += 46;

  const paidStr = `INR ${Number(booking.totalPrice || 0).toFixed(2)}`;
  drawField('Total Amount Paid', paidStr, margin + 24, y, colW);
  drawField('Payment ID', booking.razorpayPaymentId || 'Verified', margin + 24 + colW, y, colW);

  // Footer
  doc
    .fillColor(COLORS.textMuted)
    .font('Helvetica')
    .fontSize(8.5)
    .text(
      'Valid for single entry per ticket. Please carry a valid photo ID along with this e-ticket.',
      margin,
      bodyTop + 448,
      { width: contentWidth, align: 'center' }
    );
};

const generateTicketPdfBuffer = async (bookingId, requester) => {
  if (!mongoose.Types.ObjectId.isValid(bookingId)) {
    throw new AppError('Invalid booking ID format', 400);
  }

  const booking = await Booking.findById(bookingId)
    .populate('user', 'name')
    .populate('event', 'name eventCode category venue date price');

  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  const ownerId = booking.user?._id ? booking.user._id.toString() : booking.user.toString();
  if (ownerId !== requester.id && requester.role !== 'admin') {
    throw new AppError('You are not authorized to download tickets for this booking', 403);
  }

  if (booking.status !== 'confirmed' || booking.paymentStatus !== 'paid') {
    throw new AppError('Tickets are only available for confirmed paid bookings', 400);
  }

  const tickets = await ensureBookingTickets(booking);

  const doc = new PDFDocument({ size: 'A4', margin: 44 });
  const chunks = [];

  const pdfPromise = new Promise((resolve, reject) => {
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
  });

  for (let i = 0; i < tickets.length; i += 1) {
    if (i > 0) doc.addPage();
    await renderTicketPage(doc, booking, tickets[i], i, tickets.length);
  }

  doc.end();
  return pdfPromise;
};

module.exports = {
  generateTicketPdfBuffer,
  ensureBookingTickets,
};
