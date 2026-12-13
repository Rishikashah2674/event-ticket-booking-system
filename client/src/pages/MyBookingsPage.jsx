import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  getMyBookings,
  cancelBooking,
  downloadBookingTicket,
} from '../services/bookingService';
import {
  extractErrorMessage,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatTime,
} from '../utils/formatters';
import { getEventImage } from '../utils/eventMedia';
import Alert from '../components/Alert';
import Icon from '../components/Icon';
import SmartImage from '../components/SmartImage';
import ConfirmDialog from '../components/ConfirmDialog';

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'cancelled', label: 'Cancelled' },
];

const isUpcomingBooking = (booking) => {
  const eventDate = booking.event?.date ? new Date(booking.event.date) : null;
  return eventDate ? eventDate > new Date() : false;
};

function BookingSkeleton() {
  return (
    <div className="surface flex flex-col gap-5 p-4 sm:flex-row" aria-hidden="true">
      <div className="skeleton h-40 w-full rounded-xl sm:h-32 sm:w-48" />
      <div className="flex-1 space-y-3 py-1">
        <div className="skeleton h-3 w-24 rounded-full" />
        <div className="skeleton h-5 w-2/3 rounded-lg" />
        <div className="skeleton h-3 w-1/2 rounded-full" />
        <div className="skeleton h-3 w-1/3 rounded-full" />
      </div>
    </div>
  );
}

function StatusBadge({ status, past }) {
  if (status === 'cancelled' || status === 'failed') {
    return <span className="badge bg-coral/15 text-coral ring-1 ring-coral/30">{status}</span>;
  }
  if (status === 'pending') {
    return <span className="badge bg-amber-400/15 text-amber-300 ring-1 ring-amber-400/30">{status}</span>;
  }
  if (past) {
    return <span className="badge bg-white/10 text-muted">Past event · {status}</span>;
  }
  return (
    <span className="badge bg-emerald-400/15 text-emerald-300 ring-1 ring-emerald-400/30">
      {status}
    </span>
  );
}

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [confirmingBooking, setConfirmingBooking] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [tab, setTab] = useState('all');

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
      setConfirmingBooking(null);
      await fetchBookings();
    } catch (err) {
      setConfirmingBooking(null);
      setError(extractErrorMessage(err, 'Could not cancel booking'));
    } finally {
      setCancellingId(null);
    }
  };

  const handleDownloadTicket = async (bookingId) => {
    setDownloadingId(bookingId);
    setError('');
    try {
      await downloadBookingTicket(bookingId);
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not download ticket PDF'));
    } finally {
      setDownloadingId(null);
    }
  };

  const counts = useMemo(
    () => ({
      all: bookings.length,
      upcoming: bookings.filter((b) => b.status === 'confirmed' && isUpcomingBooking(b)).length,
      confirmed: bookings.filter((b) => b.status === 'confirmed').length,
      cancelled: bookings.filter((b) => b.status === 'cancelled').length,
    }),
    [bookings]
  );

  const visible = useMemo(() => {
    switch (tab) {
      case 'upcoming':
        return bookings.filter((b) => b.status === 'confirmed' && isUpcomingBooking(b));
      case 'confirmed':
        return bookings.filter((b) => b.status === 'confirmed');
      case 'cancelled':
        return bookings.filter((b) => b.status === 'cancelled');
      default:
        return bookings;
    }
  }, [bookings, tab]);

  const totalSpent = bookings
    .filter((b) => b.status === 'confirmed')
    .reduce((sum, b) => sum + (Number(b.totalPrice) || 0), 0);

  return (
    <div className="relative">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-brand-gradient-soft"
        aria-hidden="true"
      />
      <div className="container-page relative space-y-8 py-10 sm:py-14">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-coral">
              Your tickets
            </span>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-snow sm:text-4xl">
              My Bookings
            </h1>
            <p className="mt-2 text-sm text-muted">
              View your ticket reservations and manage cancellations.
            </p>
          </div>
          <Link to="/events" className="btn-primary self-start sm:self-auto">
            <Icon name="compass" className="h-4 w-4" /> Browse Events
          </Link>
        </div>

        {!loading && bookings.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: 'Total bookings', value: counts.all, icon: 'ticket' },
              { label: 'Upcoming', value: counts.upcoming, icon: 'calendar' },
              { label: 'Cancelled', value: counts.cancelled, icon: 'close' },
              { label: 'Confirmed spend', value: formatCurrency(totalSpent), icon: 'sparkles' },
            ].map((stat) => (
              <div key={stat.label} className="surface flex items-center gap-3 p-4">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand/15 text-lavender">
                  <Icon name={stat.icon} className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-lg font-extrabold text-snow">{stat.value}</p>
                  <p className="truncate text-xs text-muted">{stat.label}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        <Alert type="error" message={error} onDismiss={() => setError('')} />
        <Alert type="success" message={feedback} onDismiss={() => setFeedback('')} />

        {!loading && bookings.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Filter bookings">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={tab === t.key}
                onClick={() => setTab(t.key)}
                className={`whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold transition ${
                  tab === t.key
                    ? 'border-transparent bg-brand-gradient text-white shadow-glow'
                    : 'border-line bg-card text-muted hover:text-snow'
                }`}
              >
                {t.label}
                <span className="ml-1.5 opacity-70">{counts[t.key]}</span>
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <div className="space-y-4" role="status" aria-label="Loading your bookings...">
            <span className="sr-only">Loading your bookings...</span>
            <BookingSkeleton />
            <BookingSkeleton />
            <BookingSkeleton />
          </div>
        ) : bookings.length === 0 ? (
          <div className="surface relative flex flex-col items-center overflow-hidden px-6 py-16 text-center">
            <div
              className="pointer-events-none absolute -top-20 h-48 w-48 rounded-full bg-brand/20 blur-3xl"
              aria-hidden="true"
            />
            <span className="relative inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-gradient text-white shadow-glow">
              <Icon name="ticket" className="h-8 w-8" />
            </span>
            <h2 className="relative mt-5 text-xl font-bold text-snow">No bookings yet</h2>
            <p className="relative mt-2 max-w-sm text-sm text-muted">
              You haven&apos;t booked any tickets yet. Explore upcoming events to reserve seats!
            </p>
            <Link to="/events" className="btn-primary relative mt-6">
              Explore Events <Icon name="arrowRight" className="h-4 w-4" />
            </Link>
          </div>
        ) : visible.length === 0 ? (
          <p className="surface p-10 text-center text-sm text-muted">
            No bookings in this view.
          </p>
        ) : (
          <div className="space-y-4">
            {visible.map((booking, i) => {
              const isConfirmed =
                booking.status === 'confirmed' &&
                booking.paymentStatus !== 'pending' &&
                booking.paymentStatus !== 'failed';
              const upcoming = isUpcomingBooking(booking);
              const canCancel = isConfirmed && upcoming;
              const ev = booking.event && typeof booking.event === 'object' ? booking.event : {};

              return (
                <article
                  key={booking.id}
                  className={`surface group flex animate-fade-up flex-col overflow-hidden transition hover:border-brand/40 sm:flex-row ${
                    isConfirmed ? '' : 'opacity-75'
                  }`}
                  style={{ animationDelay: `${Math.min(i, 6) * 50}ms` }}
                >
                  <div className="relative h-40 shrink-0 overflow-hidden bg-ink sm:h-auto sm:w-52">
                    <SmartImage
                      src={getEventImage(ev, 480, 360)}
                      alt=""
                      className={`h-full w-full transition-transform duration-700 group-hover:scale-105 ${
                        isConfirmed ? '' : 'grayscale'
                      }`}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-card/80 to-transparent sm:bg-gradient-to-r sm:from-transparent sm:to-card/60" />
                  </div>

                  <div className="flex flex-1 flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center">
                    <div className="min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={booking.status} past={isConfirmed && !upcoming} />
                        {booking.paymentStatus && (
                          <span
                            className={`badge capitalize ${
                              booking.paymentStatus === 'paid'
                                ? 'bg-emerald-500/15 text-emerald-300'
                                : booking.paymentStatus === 'failed'
                                  ? 'bg-coral/15 text-coral'
                                  : 'bg-amber-500/15 text-amber-300'
                            }`}
                          >
                            Payment: {booking.paymentStatus}
                          </span>
                        )}
                        {ev.category && (
                          <span className="badge bg-white/5 text-muted">{ev.category}</span>
                        )}
                        {ev.eventCode && (
                          <span className="text-xs font-semibold text-lavender">{ev.eventCode}</span>
                        )}
                      </div>

                      <h2 className="text-lg font-bold text-snow">{ev.name || 'Event'}</h2>

                      <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
                        <span className="flex items-center gap-1.5">
                          <Icon name="calendar" className="h-4 w-4 text-lavender" />
                          {formatDate(ev.date)} · {formatTime(ev.date)}
                        </span>
                        {ev.venue && (
                          <span className="flex min-w-0 items-center gap-1.5">
                            <Icon name="pin" className="h-4 w-4 shrink-0 text-lavender" />
                            <span className="truncate">{ev.venue}</span>
                          </span>
                        )}
                      </div>

                      <dl className="grid grid-cols-3 gap-4 pt-2 text-xs sm:flex sm:gap-8">
                        <div>
                          <dt className="text-muted">Tickets</dt>
                          <dd className="mt-0.5 text-sm font-bold text-snow">{booking.ticketCount}</dd>
                        </div>
                        <div>
                          <dt className="text-muted">Total Paid</dt>
                          <dd className="mt-0.5 text-sm font-bold text-snow">
                            {formatCurrency(booking.totalPrice)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-muted">Booked On</dt>
                          <dd className="mt-0.5 text-sm font-bold text-snow">
                            {formatDateTime(booking.paidAt || booking.bookingDate)}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {isConfirmed && booking.paymentStatus === 'paid' && (
                        <button
                          type="button"
                          onClick={() => handleDownloadTicket(booking.id)}
                          disabled={downloadingId === booking.id}
                          className="btn shrink-0 border border-brand/40 bg-brand/15 text-snow hover:bg-brand/25 disabled:opacity-60"
                        >
                          <Icon name="ticket" className="h-4 w-4 text-lavender" />
                          {downloadingId === booking.id ? 'Downloading...' : 'Download Ticket'}
                        </button>
                      )}
                      {canCancel && (
                        <button
                          type="button"
                          onClick={() => setConfirmingBooking(booking)}
                          className="btn shrink-0 border border-coral/40 bg-coral/10 text-coral hover:bg-coral/20"
                        >
                          Cancel Booking
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(confirmingBooking)}
        title="Cancel this booking?"
        description={
          confirmingBooking
            ? `Your ${confirmingBooking.ticketCount} ${
                confirmingBooking.ticketCount === 1 ? 'ticket' : 'tickets'
              } for ${confirmingBooking.event?.name || 'this event'} will be released. This cannot be undone.`
            : ''
        }
        confirmLabel="Confirm Cancel"
        cancelLabel="Keep Booking"
        busy={Boolean(cancellingId)}
        busyLabel="Cancelling..."
        onConfirm={() => confirmingBooking && handleCancel(confirmingBooking.id)}
        onCancel={() => setConfirmingBooking(null)}
      />
    </div>
  );
}
