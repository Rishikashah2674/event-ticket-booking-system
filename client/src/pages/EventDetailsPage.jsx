import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { getEvents } from '../services/eventService';
import {
  createRazorpayOrder,
  verifyRazorpayPayment,
  cancelRazorpayOrder,
} from '../services/paymentService';
import { downloadBookingTicket } from '../services/bookingService';
import { loadRazorpayScript } from '../utils/razorpayCheckout';
import { useAuth } from '../hooks/useAuth';
import {
  extractErrorMessage,
  formatCurrency,
  formatDate,
  formatTime,
} from '../utils/formatters';
import { getEventImage, getCategoryMeta, splitVenue } from '../utils/eventMedia';
import { getAvailability } from '../components/EventCard';
import SmartImage from '../components/SmartImage';
import Alert from '../components/Alert';
import Icon from '../components/Icon';
import Spinner from '../components/Spinner';
import EventCard from '../components/EventCard';

function InfoTile({ icon, label, value, sub }) {
  const handleDownloadTicket = async () => {
    if (!confirmedBookingId || downloadingPdf) return;
    setDownloadingPdf(true);
    setError('');
    try {
      await downloadBookingTicket(confirmedBookingId);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to download ticket PDF.'));
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <div className="flex items-start gap-3 rounded-2xl border border-line bg-ink/60 p-4">
      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand/15 text-lavender">
        <Icon name={icon} className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">{label}</p>
        <p className="mt-0.5 font-semibold text-snow">{value}</p>
        {sub && <p className="text-xs text-muted">{sub}</p>}
      </div>
    </div>
  );
}

function BookingPanel({ event, onBooked }) {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();
  const [ticketCount, setTicketCount] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [confirmedBookingId, setConfirmedBookingId] = useState(null);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const { soldOut, almostFull, label } = getAvailability(event);
  const hasStarted = event.date ? new Date(event.date) <= new Date() : false;
  const maxSelectable = Math.max(1, event.availableSeats);
  const totalPrice = event.price * ticketCount;
  const seatsPct =
    event.totalSeats > 0 ? Math.round((event.availableSeats / event.totalSeats) * 100) : 0;

  // Keep the selection valid if availability drops after a booking
  useEffect(() => {
    setTicketCount((prev) => Math.min(prev, maxSelectable));
  }, [maxSelectable]);

  const changeCount = (next) => {
    setError('');
    setTicketCount(Math.min(Math.max(1, next), maxSelectable));
  };

  const handleBooking = async (e) => {
    e.preventDefault();
    if (submitting) return;

    setError('');
    setSuccessMsg('');
    setConfirmedBookingId(null);

    if (!Number.isInteger(ticketCount) || ticketCount < 1 || ticketCount > event.availableSeats) {
      setError(`Please select between 1 and ${event.availableSeats} tickets.`);
      return;
    }

    setSubmitting(true);
    let createdOrderId = null;

    try {
      const sdkLoaded = await loadRazorpayScript();
      if (!sdkLoaded || !window.Razorpay) {
        setError('Unable to load Razorpay Checkout. Please check your connection and try again.');
        setSubmitting(false);
        return;
      }

      const orderRes = await createRazorpayOrder({
        eventId: event.id,
        ticketCount,
      });

      const { orderId, amount, currency, keyId, bookingId } = orderRes.data;
      createdOrderId = orderId;
      const checkoutKey = keyId || import.meta.env.VITE_RAZORPAY_KEY_ID;

      const options = {
        key: checkoutKey,
        amount,
        currency,
        name: 'EventPass',
        description: `${event.name} (${ticketCount} ${ticketCount === 1 ? 'ticket' : 'tickets'})`,
        order_id: orderId,
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
        },
        theme: {
          color: '#F43F5E',
        },
        handler: async (response) => {
          try {
            const verifyRes = await verifyRazorpayPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            setConfirmedBookingId(verifyRes?.data?.booking?.id || bookingId || null);
            setSuccessMsg(
              `Booking confirmed! ${ticketCount} ${ticketCount === 1 ? 'ticket' : 'tickets'} reserved for ${event.name}.`
            );
            onBooked(ticketCount);
            setTicketCount(1);
          } catch (verifyErr) {
            setError(extractErrorMessage(verifyErr, 'Payment verification failed.'));
          } finally {
            setSubmitting(false);
          }
        },
        modal: {
          ondismiss: async () => {
            if (createdOrderId) {
              try {
                await cancelRazorpayOrder(createdOrderId);
              } catch {
                // Ignore cleanup failure; expired orders are also released automatically
              }
            }
            setError('Payment was cancelled before completion. No seats were charged.');
            setSubmitting(false);
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', async (failEvent) => {
        if (createdOrderId) {
          try {
            await cancelRazorpayOrder(createdOrderId);
          } catch {
            // Ignore cleanup failure
          }
        }
        const reason = failEvent?.error?.description || 'Payment failed. Please try again.';
        setError(reason);
        setSubmitting(false);
      });

      rzp.open();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to initiate payment'));
      setSubmitting(false);
    }
  };

  const handleDownloadTicket = async () => {
    if (!confirmedBookingId || downloadingPdf) return;
    setDownloadingPdf(true);
    setError('');
    try {
      await downloadBookingTicket(confirmedBookingId);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to download ticket PDF.'));
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <div className="surface relative overflow-hidden p-6 shadow-card">
      <div
        className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-brand/25 blur-3xl"
        aria-hidden="true"
      />
      <div className="relative">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">Ticket price</p>
        <p className="mt-1 text-3xl font-extrabold text-snow">
          {formatCurrency(event.price)}
          <span className="ml-1 text-sm font-medium text-muted">/ person</span>
        </p>

        <div className="mt-5">
          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-1.5 text-muted">
              <Icon name="seat" className="h-4 w-4 text-lavender" /> Availability
            </span>
            <span
              className={`font-semibold ${
                soldOut ? 'text-coral' : almostFull ? 'text-amber-300' : 'text-emerald-300'
              }`}
            >
              {label}
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/5">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                soldOut ? 'bg-coral' : almostFull ? 'bg-amber-400' : 'bg-brand-gradient'
              }`}
              style={{ width: `${seatsPct}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs text-muted">
            {event.availableSeats} of {event.totalSeats} seats available
          </p>
        </div>

        <div className="mt-5 space-y-3">
          <Alert type="error" message={error} onDismiss={() => setError('')} />
          <Alert type="success" message={successMsg}>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              {confirmedBookingId && (
                <button
                  type="button"
                  onClick={handleDownloadTicket}
                  disabled={downloadingPdf}
                  className="btn-primary px-3.5 py-1.5 text-xs"
                >
                  <Icon name="ticket" className="h-3.5 w-3.5" />
                  {downloadingPdf ? 'Generating PDF...' : 'Download Ticket PDF'}
                </button>
              )}
              <Link
                to="/my-bookings"
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-200 underline-offset-2 hover:underline"
              >
                View My Bookings <Icon name="arrowRight" className="h-3.5 w-3.5" />
              </Link>
            </div>
          </Alert>
        </div>

        {!isAuthenticated ? (
          <div className="mt-5 rounded-2xl border border-brand/30 bg-brand/10 p-5 text-center">
            <Icon name="lock" className="mx-auto h-6 w-6 text-lavender" />
            <p className="mt-2 text-sm font-medium text-snow">Sign in to book tickets for this event.</p>
            <Link
              to="/login"
              state={{ from: location }}
              className="btn-primary mt-4 w-full"
            >
              Login to Book
            </Link>
            <p className="mt-3 text-xs text-muted">
              New here?{' '}
              <Link to="/register" className="font-semibold text-lavender hover:underline">
                Create an account
              </Link>
            </p>
          </div>
        ) : hasStarted ? (
          <div className="mt-5 rounded-2xl border border-coral/30 bg-coral/10 p-4 text-center text-sm font-semibold text-coral">
            Booking is closed because this event has already started.
          </div>
        ) : soldOut ? (
          <div className="mt-5 rounded-2xl border border-coral/30 bg-coral/10 p-4 text-center text-sm font-semibold text-coral">
            This event is currently sold out.
          </div>
        ) : (
          <form onSubmit={handleBooking} className="mt-5 space-y-5 border-t border-line pt-5">
            <div className="flex items-center justify-between gap-4">
              <label htmlFor="ticketCount" className="text-sm font-semibold text-snow">
                Ticket Quantity
              </label>
              <div className="flex items-center rounded-xl border border-line bg-ink">
                <button
                  type="button"
                  onClick={() => changeCount(ticketCount - 1)}
                  disabled={ticketCount <= 1}
                  aria-label="Decrease tickets"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-l-xl text-snow transition hover:bg-brand/20 disabled:opacity-30"
                >
                  <Icon name="minus" className="h-4 w-4" />
                </button>
                <input
                  id="ticketCount"
                  type="number"
                  min={1}
                  max={maxSelectable}
                  value={ticketCount}
                  onChange={(e) => changeCount(Math.floor(Number(e.target.value)) || 1)}
                  className="h-10 w-14 border-x border-line bg-transparent text-center text-sm font-bold text-snow [appearance:textfield] focus:outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                />
                <button
                  type="button"
                  onClick={() => changeCount(ticketCount + 1)}
                  disabled={ticketCount >= maxSelectable}
                  aria-label="Increase tickets"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-r-xl text-snow transition hover:bg-brand/20 disabled:opacity-30"
                >
                  <Icon name="plus" className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="rounded-2xl bg-ink p-4">
              <div className="flex justify-between text-sm text-muted">
                <span>
                  {formatCurrency(event.price)} × {ticketCount}
                </span>
                <span>{formatCurrency(totalPrice)}</span>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
                <span className="text-sm font-semibold text-snow">Total Price</span>
                <span data-testid="booking-total" className="text-2xl font-extrabold text-gradient">
                  {formatCurrency(totalPrice)}
                </span>
              </div>
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3.5 text-base">
              <Icon name="ticket" className="h-5 w-5" />
              {submitting ? 'Processing Payment...' : `Proceed to Pay ${formatCurrency(totalPrice)}`}
            </button>
            <p className="flex items-center justify-center gap-1.5 text-xs text-muted">
              <Icon name="shield" className="h-3.5 w-3.5" /> Free cancellation until the event starts
            </p>
          </form>
        )}
      </div>
    </div>
  );
}

export default function EventDetailsPage() {
  const { id } = useParams();
  const location = useLocation();
  const initialEvent = location.state?.event?.id === id ? location.state.event : null;

  const [event, setEvent] = useState(initialEvent);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(!initialEvent);
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);

  // The API has no single-event endpoint; the list endpoint returns all upcoming events.
  const loadEvent = useCallback(async () => {
    setError('');
    try {
      const response = await getEvents();
      const all = response?.data?.events || [];
      const found = all.find((ev) => ev.id === id);
      if (found) {
        setEvent(found);
        setNotFound(false);
        setRelated(
          all
            .filter((ev) => ev.id !== id && ev.category === found.category)
            .concat(all.filter((ev) => ev.id !== id && ev.category !== found.category))
            .slice(0, 4)
        );
      } else {
        setEvent(null);
        setNotFound(true);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load event'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadEvent();
  }, [loadEvent]);

  const handleBooked = (count) => {
    setEvent((prev) =>
      prev ? { ...prev, availableSeats: Math.max(0, prev.availableSeats - count) } : prev
    );
  };

  const categoryMeta = useMemo(() => getCategoryMeta(event?.category), [event?.category]);

  if (loading) {
    const handleDownloadTicket = async () => {
    if (!confirmedBookingId || downloadingPdf) return;
    setDownloadingPdf(true);
    setError('');
    try {
      await downloadBookingTicket(confirmedBookingId);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to download ticket PDF.'));
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
      <div className="container-page py-16">
        <Spinner label="Loading event details..." />
      </div>
    );
  }

  if (!event) {
    const handleDownloadTicket = async () => {
    if (!confirmedBookingId || downloadingPdf) return;
    setDownloadingPdf(true);
    setError('');
    try {
      await downloadBookingTicket(confirmedBookingId);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to download ticket PDF.'));
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
      <div className="container-page py-20">
        <div className="surface mx-auto flex max-w-lg flex-col items-center p-10 text-center">
          <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-coral/15 text-coral">
            <Icon name="alert" className="h-7 w-7" />
          </span>
          <h1 className="mt-4 text-xl font-bold text-snow">
            {notFound ? 'Event not available' : 'Could not load this event'}
          </h1>
          <p className="mt-2 text-sm text-muted">
            {notFound
              ? 'This event may have ended or been removed.'
              : error || 'Please try again in a moment.'}
          </p>
          <Link to="/events" className="btn-primary mt-6">
            Explore Events
          </Link>
        </div>
      </div>
    );
  }

  const { place, city } = splitVenue(event.venue);

  const handleDownloadTicket = async () => {
    if (!confirmedBookingId || downloadingPdf) return;
    setDownloadingPdf(true);
    setError('');
    try {
      await downloadBookingTicket(confirmedBookingId);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to download ticket PDF.'));
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <div>
      {/* Banner */}
      <section className="relative -mt-16 overflow-hidden pt-16">
        <div className="absolute inset-0">
          <SmartImage
            src={getEventImage(event, 1600, 900)}
            alt=""
            loading="eager"
            className="h-full w-full scale-105 blur-[2px]"
          />
          <div className="absolute inset-0 bg-night/70" />
          <div className="absolute inset-0 bg-gradient-to-t from-night via-night/60 to-night/30" />
        </div>

        <div className="container-page relative grid gap-8 pb-12 pt-8 md:grid-cols-[280px_1fr] md:items-end lg:pb-16">
          <div className="mx-auto w-full max-w-[280px] overflow-hidden rounded-2xl border border-white/10 shadow-card md:mx-0">
            <div className="aspect-[3/4]">
              <SmartImage
                src={getEventImage(event, 600, 800)}
                alt={`${event.name} poster`}
                loading="eager"
                className="h-full w-full"
              />
            </div>
          </div>

          <div className="animate-fade-up">
            <Link
              to="/events"
              className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-snow"
            >
              <Icon name="arrowLeft" className="h-4 w-4" /> All events
            </Link>
            <div className="flex flex-wrap items-center gap-2">
              <span className="badge bg-brand/20 text-lavender ring-1 ring-brand/40">
                {categoryMeta && <Icon name={categoryMeta.icon} className="h-3.5 w-3.5" />}
                {event.category}
              </span>
              <span className="badge bg-white/10 text-muted">{event.eventCode}</span>
            </div>
            <h1 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight text-snow sm:text-4xl lg:text-5xl">
              {event.name}
            </h1>
            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
              <span className="flex items-center gap-2">
                <Icon name="calendar" className="h-4 w-4 text-lavender" />
                {formatDate(event.date)}
              </span>
              <span className="flex items-center gap-2">
                <Icon name="clock" className="h-4 w-4 text-lavender" />
                {formatTime(event.date)}
              </span>
              <span className="flex items-center gap-2">
                <Icon name="pin" className="h-4 w-4 text-lavender" />
                {event.venue}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Content */}
      <div className="container-page grid gap-8 py-10 lg:grid-cols-[1fr_380px]">
        <div className="space-y-8">
          {error && <Alert type="error" message={error} />}

          <section className="surface p-6 sm:p-8">
            <h2 className="text-xl font-bold text-snow">About this event</h2>
            <p className="mt-4 whitespace-pre-line leading-relaxed text-muted">{event.description}</p>
          </section>

          <section className="grid gap-4 sm:grid-cols-2">
            <InfoTile icon="calendar" label="Date" value={formatDate(event.date)} />
            <InfoTile icon="clock" label="Start time" value={formatTime(event.date)} />
            <InfoTile icon="pin" label="Venue" value={place || event.venue} sub={city} />
            <InfoTile
              icon="seat"
              label="Seats"
              value={`${event.availableSeats} available`}
              sub={`${event.totalSeats} total capacity`}
            />
          </section>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <BookingPanel event={event} onBooked={handleBooked} />
        </aside>
      </div>

      {related.length > 0 && (
        <section className="container-page pb-4 pt-6">
          <h2 className="mb-6 text-2xl font-extrabold tracking-tight text-snow">
            You might also like
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((ev, i) => (
              <EventCard key={ev.id} event={ev} index={i} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
