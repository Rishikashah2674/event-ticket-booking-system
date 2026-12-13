import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getEvents } from '../services/eventService';
import { useAuth } from '../hooks/useAuth';
import { extractErrorMessage, formatCurrency, formatDate, formatTime } from '../utils/formatters';
import { CATEGORIES, PHOTOS, getEventImage, splitVenue, unsplash } from '../utils/eventMedia';
import EventCard from '../components/EventCard';
import { EventGridSkeleton } from '../components/EventCardSkeleton';
import CategoryGrid from '../components/CategoryGrid';
import SmartImage from '../components/SmartImage';
import Alert from '../components/Alert';
import Icon from '../components/Icon';

const TRENDING_LIMIT = 4;
const UPCOMING_LIMIT = 8;

const bookedRatio = (ev) =>
  ev.totalSeats > 0 ? (ev.totalSeats - ev.availableSeats) / ev.totalSeats : 0;

function SectionHeader({ eyebrow, title, subtitle, action }) {
  return (
    <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
      <div>
        {eyebrow && (
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-coral">{eyebrow}</span>
        )}
        <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-snow sm:text-3xl">{title}</h2>
        {subtitle && <p className="mt-1.5 text-sm text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

function FeaturedEvent({ event }) {
  const { place, city } = splitVenue(event.venue);
  return (
    <Link
      to={`/events/${event.id}`}
      state={{ event }}
      className="glass group block w-full max-w-sm overflow-hidden rounded-3xl p-3 shadow-card transition hover:border-brand/50"
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
        <SmartImage
          src={getEventImage(event, 640, 480)}
          alt=""
          className="h-full w-full transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-night/90 via-night/10 to-transparent" />
        <span className="badge absolute left-3 top-3 bg-coral text-white">
          <Icon name="flame" className="h-3.5 w-3.5" /> Featured
        </span>
        <div className="absolute inset-x-0 bottom-0 p-4">
          <span className="badge bg-white/15 text-lavender backdrop-blur-md">{event.category}</span>
          <p className="mt-2 text-lg font-bold leading-snug text-snow">{event.name}</p>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 px-2 pb-1 pt-4">
        <div className="min-w-0 space-y-1 text-xs text-muted">
          <p className="flex items-center gap-1.5">
            <Icon name="calendar" className="h-3.5 w-3.5 text-lavender" />
            {formatDate(event.date)} · {formatTime(event.date)}
          </p>
          <p className="flex items-center gap-1.5 truncate">
            <Icon name="pin" className="h-3.5 w-3.5 shrink-0 text-lavender" />
            <span className="truncate">{city || place}</span>
          </p>
        </div>
        <div className="text-right">
          <span className="block text-[10px] uppercase tracking-wider text-muted">From</span>
          <span className="text-lg font-extrabold text-snow">{formatCurrency(event.price)}</span>
        </div>
      </div>
    </Link>
  );
}

export default function HomePage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await getEvents();
      setEvents(response?.data?.events || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load events'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const upcoming = useMemo(
    () => [...events].sort((a, b) => new Date(a.date) - new Date(b.date)),
    [events]
  );

  // "Trending" = highest share of seats already booked (real booking data), soonest first on ties.
  const trending = useMemo(
    () =>
      [...events]
        .filter((ev) => ev.availableSeats > 0)
        .sort((a, b) => bookedRatio(b) - bookedRatio(a) || new Date(a.date) - new Date(b.date))
        .slice(0, TRENDING_LIMIT),
    [events]
  );

  const categoryCounts = useMemo(
    () =>
      events.reduce((acc, ev) => {
        const key = String(ev.category || '').toLowerCase();
        acc[key] = (acc[key] || 0) + 1;
        return acc;
      }, {}),
    [events]
  );

  // Avoid repeating the trending cards in "Upcoming" when there are enough other events.
  const upcomingToShow = useMemo(() => {
    const trendingIds = new Set(trending.map((ev) => ev.id));
    const rest = upcoming.filter((ev) => !trendingIds.has(ev.id));
    return (rest.length >= 4 ? rest : upcoming).slice(0, UPCOMING_LIMIT);
  }, [upcoming, trending]);

  const featured = trending[0];

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const term = search.trim();
    navigate(term ? `/events?search=${encodeURIComponent(term)}` : '/events');
  };

  return (
    <div>
      {/* HERO */}
      <section className="relative -mt-16 overflow-hidden pt-16">
        <div className="absolute inset-0">
          <SmartImage
            src={unsplash(PHOTOS.heroConcert, 1920, 1080)}
            alt=""
            loading="eager"
            fetchpriority="high"
            className="h-full w-full"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-night via-night/85 to-night/40" />
          <div className="absolute inset-0 bg-gradient-to-t from-night via-transparent to-night/60" />
        </div>
        <div
          className="pointer-events-none absolute -left-24 top-24 h-72 w-72 rounded-full bg-brand/30 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute bottom-0 right-10 h-64 w-64 rounded-full bg-coral/20 blur-3xl"
          aria-hidden="true"
        />

        <div className="container-page relative grid min-h-[600px] items-center gap-12 py-16 lg:grid-cols-[1.25fr_1fr] lg:py-24">
          <div className="animate-fade-up">
            <span className="glass inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold text-lavender">
              <Icon name="sparkles" className="h-4 w-4" />
              Live events, booked in seconds
            </span>
            <h1 className="mt-6 text-4xl font-extrabold leading-[1.08] tracking-tight text-snow sm:text-5xl lg:text-6xl">
              Discover Experiences{' '}
              <span className="text-gradient">Worth Remembering</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
              From sold-out concerts and stand-up nights to tech summits and food festivals —
              find what&apos;s happening near you and reserve your seats instantly.
            </p>

            <form
              onSubmit={handleSearchSubmit}
              className="glass mt-8 flex max-w-xl flex-col gap-2 rounded-2xl p-2 shadow-card sm:flex-row"
              role="search"
            >
              <label className="relative flex-1">
                <span className="sr-only">Search events</span>
                <Icon
                  name="search"
                  className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search events, venues or categories"
                  aria-label="Search events"
                  className="w-full rounded-xl bg-transparent py-3 pl-12 pr-4 text-sm text-snow placeholder-muted/80 focus:outline-none"
                />
              </label>
              <button type="submit" className="btn-primary px-6 py-3">
                Search
              </button>
            </form>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link to="/events" className="btn-ghost">
                <Icon name="compass" className="h-4 w-4" />
                Explore Events
              </Link>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.slice(0, 4).map((c) => (
                  <Link
                    key={c.name}
                    to={`/events?category=${encodeURIComponent(c.name)}`}
                    className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-muted transition hover:border-brand/50 hover:text-snow"
                  >
                    {c.name}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <div className="hidden justify-end lg:flex">
            {loading ? (
              <div className="glass w-full max-w-sm rounded-3xl p-3" aria-hidden="true">
                <div className="skeleton aspect-[4/3] rounded-2xl" />
                <div className="skeleton mt-4 h-4 w-2/3 rounded-full" />
                <div className="skeleton mt-2 h-3 w-1/2 rounded-full" />
              </div>
            ) : (
              featured && <FeaturedEvent event={featured} />
            )}
          </div>
        </div>
      </section>

      <div className="container-page space-y-20 pt-6">
        {error && (
          <Alert type="error" message={error}>
            <button
              type="button"
              onClick={fetchEvents}
              className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold underline-offset-2 hover:underline"
            >
              <Icon name="refresh" className="h-3.5 w-3.5" /> Try again
            </button>
          </Alert>
        )}

        {/* CATEGORIES */}
        <section aria-labelledby="categories-heading">
          <SectionHeader
            eyebrow="Browse"
            title={<span id="categories-heading">Explore by Category</span>}
            subtitle="Find your kind of night out."
          />
          <CategoryGrid counts={categoryCounts} />
        </section>

        {/* TRENDING */}
        <section aria-labelledby="trending-heading">
          <SectionHeader
            eyebrow="Hot right now"
            title={<span id="trending-heading">Trending Events</span>}
            subtitle="Events selling fastest, based on seats already booked."
            action={
              <Link
                to="/events"
                className="inline-flex items-center gap-1 text-sm font-semibold text-lavender hover:text-snow"
              >
                See all <Icon name="arrowRight" className="h-4 w-4" />
              </Link>
            }
          />
          {loading ? (
            <EventGridSkeleton count={4} label="Loading trending events..." />
          ) : trending.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {trending.map((event, i) => (
                <EventCard key={event.id} event={event} index={i} />
              ))}
            </div>
          ) : (
            !error && (
              <p className="surface p-8 text-center text-sm text-muted">
                No events with open seats right now. Check back soon!
              </p>
            )
          )}
        </section>

        {/* UPCOMING */}
        <section aria-labelledby="upcoming-heading">
          <SectionHeader
            eyebrow="Mark your calendar"
            title={<span id="upcoming-heading">Upcoming Events</span>}
            subtitle={
              loading
                ? 'Loading the latest line-up...'
                : `${events.length} ${events.length === 1 ? 'event' : 'events'} coming up`
            }
            action={
              <Link to="/events" className="btn-ghost px-4 py-2">
                View all events <Icon name="arrowRight" className="h-4 w-4" />
              </Link>
            }
          />
          {loading ? (
            <EventGridSkeleton count={4} label="Loading upcoming events..." />
          ) : upcoming.length === 0 ? (
            !error && (
              <div className="surface flex flex-col items-center p-12 text-center">
                <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-brand/15 text-lavender">
                  <Icon name="calendar" className="h-7 w-7" />
                </span>
                <h3 className="mt-4 text-lg font-bold text-snow">No upcoming events found</h3>
                <p className="mt-1 text-sm text-muted">New events are added regularly.</p>
              </div>
            )
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {upcomingToShow.map((event, i) => (
                <EventCard key={event.id} event={event} index={i} />
              ))}
            </div>
          )}
        </section>

        {/* CTA */}
        <section className="relative overflow-hidden rounded-3xl border border-line">
          <SmartImage
            src={unsplash(PHOTOS.confetti, 1600, 600)}
            alt=""
            className="absolute inset-0 h-full w-full"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-brand/90 via-night/85 to-coral/70" />
          <div className="relative flex flex-col items-start justify-between gap-6 p-8 sm:p-12 md:flex-row md:items-center">
            <div>
              <h2 className="text-2xl font-extrabold text-white sm:text-3xl">
                {isAuthenticated ? 'Your tickets, all in one place' : 'Never miss a show again'}
              </h2>
              <p className="mt-2 max-w-lg text-sm text-white/80">
                {isAuthenticated
                  ? 'Review upcoming plans, check booking details and cancel eligible bookings anytime.'
                  : 'Create a free EventPass account to book seats instantly and manage every booking in one place.'}
              </p>
            </div>
            <Link
              to={isAuthenticated ? '/my-bookings' : '/register'}
              className="btn bg-white px-6 py-3 text-night shadow-card hover:bg-snow"
            >
              {isAuthenticated ? 'Go to My Bookings' : 'Create Free Account'}
              <Icon name="arrowRight" className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
