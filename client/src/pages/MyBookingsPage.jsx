import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { getMyBookings, cancelBooking } from '../services/bookingService';
import { extractErrorMessage, formatCurrency, formatDateTime } from '../utils/formatters';
import Alert from '../components/Alert';
import Spinner from '../components/Spinner';

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [confirmingId, setConfirmingId] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await getMyBookings();
      setBookings(response?.data?.bookings || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load your bookings'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const handleCancel = async (bookingId) => {
    setCancellingId(bookingId);
    setError('');
    setFeedback('');
    try {
      await cancelBooking(bookingId);
      setFeedback('Booking cancelled and seats restored.');
      setConfirmingId(null);
      await fetchBookings();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not cancel booking'));
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">My Bookings</h1>
          <p className="mt-1 text-sm text-slate-600">
            View your ticket reservations and manage cancellations.
          </p>
        </div>
        <Link
          to="/"
          className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          Browse Events
        </Link>
      </div>

      <Alert type="error" message={error} />
      <Alert type="success" message={feedback} />

      {loading ? (
        <Spinner label="Loading your bookings..." />
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <h2 className="text-lg font-bold text-slate-800">No bookings yet</h2>
          <p className="mt-1 text-sm text-slate-500">
            You haven&apos;t booked any tickets yet. Explore upcoming events to reserve seats!
          </p>
          <Link
            to="/"
            className="mt-4 inline-block rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Explore Events
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const isConfirmed = booking.status === 'confirmed';
            const eventDate = booking.event?.date ? new Date(booking.event.date) : null;
            const isUpcoming = eventDate ? eventDate > new Date() : false;
            const canCancel = isConfirmed && isUpcoming;

            return (
              <article
                key={booking.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                        isConfirmed
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {booking.status}
                    </span>
                    {booking.event?.eventCode && (
                      <span className="text-xs font-semibold text-indigo-600">
                        {booking.event.eventCode}
                      </span>
                    )}
                  </div>

                  <h2 className="text-lg font-bold text-slate-900">
                    {booking.event?.name || 'Event'}
                  </h2>

                  <p className="text-sm text-slate-600">
                    {booking.event?.venue} • {formatDateTime(booking.event?.date)}
                  </p>

                  <div className="flex flex-wrap gap-4 pt-1 text-xs font-medium text-slate-500">
                    <span>Tickets: <strong className="text-slate-800">{booking.ticketCount}</strong></span>
                    <span>Total Paid: <strong className="text-slate-800">{formatCurrency(booking.totalPrice)}</strong></span>
                    <span>Booked On: <strong className="text-slate-800">{formatDateTime(booking.bookingDate)}</strong></span>
                  </div>
                </div>

                {canCancel && (
                  <div className="flex items-center gap-2">
                    {confirmingId === booking.id ? (
                      <>
                        <button
                          type="button"
                          disabled={cancellingId === booking.id}
                          onClick={() => handleCancel(booking.id)}
                          className="rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                        >
                          {cancellingId === booking.id ? 'Cancelling...' : 'Confirm Cancel'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmingId(null)}
                          className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          Keep Booking
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmingId(booking.id)}
                        className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                      >
                        Cancel Booking
                      </button>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
