import { useState, useEffect, useCallback } from 'react';
import { getEvents } from '../services/eventService';
import { extractErrorMessage } from '../utils/formatters';
import EventCard from '../components/EventCard';
import EventModal from '../components/EventModal';
import Alert from '../components/Alert';
import Spinner from '../components/Spinner';

const INITIAL_FILTERS = {
  search: '',
  category: '',
  date: '',
  minPrice: '',
  maxPrice: '',
};

export default function HomePage() {
  const [events, setEvents] = useState([]);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedEvent, setSelectedEvent] = useState(null);

  const fetchEvents = useCallback(async (activeFilters) => {
    setLoading(true);
    setError('');
    try {
      const response = await getEvents(activeFilters);
      setEvents(response?.data?.events || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load events'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEvents(INITIAL_FILTERS);
  }, [fetchEvents]);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchEvents(filters);
  };

  const handleClearFilters = () => {
    setFilters(INITIAL_FILTERS);
    fetchEvents(INITIAL_FILTERS);
  };

  const handleBookingSuccess = (eventId, bookedCount) => {
    setEvents((prev) =>
      prev.map((ev) =>
        ev.id === eventId
          ? { ...ev, availableSeats: Math.max(0, ev.availableSeats - bookedCount) }
          : ev
      )
    );
    setSelectedEvent((prev) =>
      prev && prev.id === eventId
        ? { ...prev, availableSeats: Math.max(0, prev.availableSeats - bookedCount) }
        : prev
    );
  };

  return (
    <div className="space-y-8">
      <section className="rounded-3xl bg-gradient-to-r from-indigo-600 via-indigo-700 to-violet-700 px-6 py-10 text-white shadow-md sm:px-10">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
          Discover & Book Live Events
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-indigo-100 sm:text-base">
          Browse upcoming concerts, conferences, workshops, and shows. Reserve your seats instantly.
        </p>

        <form
          onSubmit={handleSearchSubmit}
          className="mt-6 grid grid-cols-1 gap-3 rounded-2xl bg-white/10 p-4 backdrop-blur sm:grid-cols-2 lg:grid-cols-6"
        >
          <input
            type="text"
            name="search"
            value={filters.search}
            onChange={handleFilterChange}
            placeholder="Search name, venue, category..."
            aria-label="Search events"
            className="rounded-xl border border-white/20 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none lg:col-span-2"
          />
          <input
            type="text"
            name="category"
            value={filters.category}
            onChange={handleFilterChange}
            placeholder="Category"
            aria-label="Filter by category"
            className="rounded-xl border border-white/20 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
          />
          <input
            type="date"
            name="date"
            value={filters.date}
            onChange={handleFilterChange}
            aria-label="Filter by date"
            className="rounded-xl border border-white/20 bg-white px-3.5 py-2 text-sm text-slate-900 focus:outline-none"
          />
          <div className="flex gap-2">
            <input
              type="number"
              name="minPrice"
              min="0"
              value={filters.minPrice}
              onChange={handleFilterChange}
              placeholder="Min $"
              aria-label="Minimum price"
              className="w-1/2 rounded-xl border border-white/20 bg-white px-2.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
            />
            <input
              type="number"
              name="maxPrice"
              min="0"
              value={filters.maxPrice}
              onChange={handleFilterChange}
              placeholder="Max $"
              aria-label="Maximum price"
              className="w-1/2 rounded-xl border border-white/20 bg-white px-2.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Search
            </button>
            <button
              type="button"
              onClick={handleClearFilters}
              className="rounded-xl bg-white/20 px-3 py-2 text-sm font-semibold text-white transition hover:bg-white/30"
            >
              Reset
            </button>
          </div>
        </form>
      </section>

      <Alert type="error" message={error} />

      {loading ? (
        <Spinner label="Loading upcoming events..." />
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <h2 className="text-lg font-bold text-slate-800">No upcoming events found</h2>
          <p className="mt-1 text-sm text-slate-500">
            Try adjusting your search keywords or clearing the active filters.
          </p>
        </div>
      ) : (
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900">Upcoming Events</h2>
            <span className="text-sm font-medium text-slate-500">
              {events.length} {events.length === 1 ? 'event' : 'events'} available
            </span>
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                onSelect={setSelectedEvent}
              />
            ))}
          </div>
        </section>
      )}

      <EventModal
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        onBookingSuccess={handleBookingSuccess}
      />
    </div>
  );
}
