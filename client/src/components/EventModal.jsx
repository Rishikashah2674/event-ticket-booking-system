import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { createBooking } from '../services/bookingService';
import { extractErrorMessage, formatCurrency, formatDateTime } from '../utils/formatters';
import Alert from './Alert';

export default function EventModal({ event, onClose, onBookingSuccess }) {
  const { isAuthenticated } = useAuth();
  const [ticketCount, setTicketCount] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  if (!event) return null;

  const isSoldOut = event.availableSeats <= 0;
  const totalPrice = event.price * ticketCount;

  const handleBooking = async (e) => {
    e.preventDefault();
    if (submitting) return;

    setError('');
    setSuccessMsg('');

    if (ticketCount < 1 || ticketCount > event.availableSeats) {
      setError(`Please select between 1 and ${event.availableSeats} tickets.`);
      return;
    }

    setSubmitting(true);
    try {
      await createBooking({
        eventId: event.id,
        ticketCount,
      });
      setSuccessMsg('Booking confirmed! Your tickets have been reserved.');
      if (onBookingSuccess) {
        onBookingSuccess(event.id, ticketCount);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to complete booking'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-modal-title"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <span className="inline-flex rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
              {event.category} • {event.eventCode}
            </span>
            <h2 id="event-modal-title" className="mt-1.5 text-xl font-bold text-slate-900">
              {event.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            ✕
          </button>
        </div>

        <div className="space-y-4 px-6 py-5">
          <p className="text-sm text-slate-600">{event.description}</p>

          <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-sm">
            <div>
              <span className="block text-xs text-slate-500">Date & Time</span>
              <span className="font-semibold text-slate-800">{formatDateTime(event.date)}</span>
            </div>
            <div>
              <span className="block text-xs text-slate-500">Venue</span>
              <span className="font-semibold text-slate-800">{event.venue}</span>
            </div>
            <div>
              <span className="block text-xs text-slate-500">Ticket Price</span>
              <span className="font-semibold text-slate-800">{formatCurrency(event.price)}</span>
            </div>
            <div>
              <span className="block text-xs text-slate-500">Available Seats</span>
              <span className="font-semibold text-slate-800">
                {event.availableSeats} / {event.totalSeats}
              </span>
            </div>
          </div>

          <Alert type="error" message={error} />
          <Alert type="success" message={successMsg} />

          {!isAuthenticated ? (
            <div className="rounded-xl border border-indigo-100 bg-indigo-50/70 p-4 text-center text-sm">
              <p className="font-medium text-slate-700">Sign in to book tickets for this event.</p>
              <Link
                to="/login"
                className="mt-2 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Login to Book
              </Link>
            </div>
          ) : isSoldOut ? (
            <div className="rounded-xl bg-rose-50 p-3 text-center text-sm font-semibold text-rose-700">
              This event is currently sold out.
            </div>
          ) : (
            <form onSubmit={handleBooking} className="space-y-4 border-t border-slate-200 pt-4">
              <div className="flex items-center justify-between gap-4">
                <label htmlFor="ticketCount" className="text-sm font-semibold text-slate-700">
                  Ticket Quantity
                </label>
                <input
                  id="ticketCount"
                  type="number"
                  min={1}
                  max={event.availableSeats}
                  value={ticketCount}
                  onChange={(e) => setTicketCount(Math.max(1, Number(e.target.value) || 1))}
                  className="w-24 rounded-lg border border-slate-300 px-3 py-1.5 text-center text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between rounded-xl bg-slate-100 px-4 py-3">
                <span className="text-sm font-semibold text-slate-700">Total Price</span>
                <span data-testid="booking-total" className="text-lg font-extrabold text-indigo-700">
                  {formatCurrency(totalPrice)}
                </span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? 'Processing Booking...' : 'Confirm Booking'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
