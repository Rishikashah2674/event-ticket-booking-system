import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getEvents } from '../services/eventService';
import { extractErrorMessage, getTodayLocalDateString } from '../utils/formatters';
import { CATEGORIES, CATEGORY_NAMES } from '../utils/eventMedia';
import EventCard from '../components/EventCard';
import { EventGridSkeleton } from '../components/EventCardSkeleton';
import Alert from '../components/Alert';
import Icon from '../components/Icon';

const FILTER_KEYS = ['search', 'category', 'date', 'minPrice', 'maxPrice'];

const INITIAL_FILTERS = {
  search: '',
  category: '',
  date: '',
  minPrice: '',
  maxPrice: '',
};

const filtersFromParams = (params) => {
  const minDate = getTodayLocalDateString();
  return FILTER_KEYS.reduce((acc, key) => {
    const val = params.get(key) || '';
    if (key === 'date' && val && val < minDate) {
      return { ...acc, [key]: '' };
    }
    return { ...acc, [key]: val };
  }, { ...INITIAL_FILTERS });
};

export default function ExploreEventsPage() {
  const minDate = getTodayLocalDateString();
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState(() => filtersFromParams(searchParams));
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showFilters, setShowFilters] = useState(false);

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

  // Re-run the query whenever the URL changes (e.g. a category link or the home search).
  const paramsKey = searchParams.toString();
  useEffect(() => {
    const fromUrl = filtersFromParams(new URLSearchParams(paramsKey));
    setFilters(fromUrl);
    fetchEvents(fromUrl);
  }, [paramsKey, fetchEvents]);

  const applyFilters = (next) => {
    const { minPrice, maxPrice, date } = next;
    const today = getTodayLocalDateString();
    if (date && date < today) {
      setFilters((prev) => ({ ...prev, date: '' }));
      setError('Date filter cannot be in the past. Please select today or a future date.');
      return;
    }
    if (minPrice !== '' && maxPrice !== '' && Number(minPrice) > Number(maxPrice)) {
      setError('Minimum price cannot be greater than maximum price.');
      return;
    }
    const params = new URLSearchParams();
    FILTER_KEYS.forEach((key) => {
      const value = String(next[key] ?? '').trim();
      if (value) params.set(key, value);
    });
    if (params.toString() === paramsKey) {
      // URL unchanged: fetch directly so "Search" always refreshes results.
      fetchEvents(next);
    } else {
      setSearchParams(params);
    }
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    if (name === 'date' && value && value < getTodayLocalDateString()) {
      setFilters((prev) => ({ ...prev, date: '' }));
      setError('Date filter cannot be in the past. Please select today or a future date.');
      return;
    }
    if (name === 'date') {
      setError('');
    }
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    applyFilters(filters);
  };

  const handleClear = () => {
    setFilters(INITIAL_FILTERS);
    applyFilters(INITIAL_FILTERS);
  };

  const selectCategory = (category) => {
    const next = { ...filters, category: filters.category === category ? '' : category };
    setFilters(next);
    applyFilters(next);
  };

  const activeCount = FILTER_KEYS.filter((key) => String(filters[key]).trim()).length;

  // Include any category used by existing events that isn't one of the presets.
  const categoryOptions = useMemo(() => {
    const extra = events
      .map((ev) => ev.category)
      .filter(
        (c) => c && !CATEGORY_NAMES.some((name) => name.toLowerCase() === c.toLowerCase())
      );
    const current =
      filters.category &&
      !CATEGORY_NAMES.some((n) => n.toLowerCase() === filters.category.toLowerCase())
        ? [filters.category]
        : [];
    return [...CATEGORY_NAMES, ...new Set([...extra, ...current])];
  }, [events, filters.category]);

  return (
    <div className="relative">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-brand-gradient-soft"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute right-0 top-0 h-72 w-72 rounded-full bg-brand/20 blur-3xl"
        aria-hidden="true"
      />

      <div className="container-page relative py-10 sm:py-14">
        <header className="max-w-2xl">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-coral">
            Explore
          </span>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-snow sm:text-4xl">
            Find your next experience
          </h1>
          <p className="mt-2 text-sm text-muted sm:text-base">
            Search by event name or venue, then narrow down by category, date and budget.
          </p>
        </header>

        {/* Category chips */}
        <div className="-mx-4 mt-8 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
          <div className="flex w-max gap-2 sm:w-auto sm:flex-wrap">
            <button
              type="button"
              onClick={() => selectCategory('')}
              aria-pressed={!filters.category}
              className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
                !filters.category
                  ? 'border-transparent bg-brand-gradient text-white shadow-glow'
                  : 'border-line bg-card text-muted hover:border-brand/50 hover:text-snow'
              }`}
            >
              All
            </button>
            {CATEGORIES.map((c) => {
              const active = filters.category.toLowerCase() === c.name.toLowerCase();
              return (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => selectCategory(c.name)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition ${
                    active
                      ? 'border-transparent bg-brand-gradient text-white shadow-glow'
                      : 'border-line bg-card text-muted hover:border-brand/50 hover:text-snow'
                  }`}
                >
                  <Icon name={c.icon} className="h-4 w-4" />
                  {c.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Filters */}
        <form
          onSubmit={handleSubmit}
          className="glass mt-6 rounded-2xl p-4 shadow-card sm:p-5"
          role="search"
        >
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
            <div className="relative flex-1">
              <label htmlFor="filter-search" className="label">
                Keyword
              </label>
              <Icon
                name="search"
                className="pointer-events-none absolute bottom-3 left-3.5 h-4 w-4 text-muted"
              />
              <input
                id="filter-search"
                type="text"
                name="search"
                value={filters.search}
                onChange={handleFilterChange}
                placeholder="Event name or venue"
                aria-label="Search events"
                className="input pl-10"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              aria-expanded={showFilters}
              className="btn-ghost lg:hidden"
            >
              <Icon name="filter" className="h-4 w-4" />
              {showFilters ? 'Hide filters' : 'More filters'}
              {activeCount > 0 && (
                <span className="rounded-full bg-brand px-2 py-0.5 text-[11px] text-white">
                  {activeCount}
                </span>
              )}
            </button>

            <div
              className={`${
                showFilters ? 'grid' : 'hidden'
              } grid-cols-2 gap-3 lg:grid lg:grid-cols-[180px_170px_110px_110px]`}
            >
              <div className="col-span-2 lg:col-span-1">
                <label htmlFor="filter-category" className="label">
                  Category
                </label>
                <select
                  id="filter-category"
                  name="category"
                  value={filters.category}
                  onChange={handleFilterChange}
                  aria-label="Filter by category"
                  className="input"
                >
                  <option value="">All categories</option>
                  {categoryOptions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-span-2 lg:col-span-1">
                <label htmlFor="filter-date" className="label">
                  Date
                </label>
                <input
                  id="filter-date"
                  type="date"
                  name="date"
                  min={minDate}
                  value={filters.date}
                  onChange={handleFilterChange}
                  aria-label="Filter by date"
                  className="input"
                />
              </div>
              <div>
                <label htmlFor="filter-min" className="label">
                  Min ₹
                </label>
                <input
                  id="filter-min"
                  type="number"
                  name="minPrice"
                  min="0"
                  value={filters.minPrice}
                  onChange={handleFilterChange}
                  placeholder="0"
                  aria-label="Minimum price"
                  className="input"
                />
              </div>
              <div>
                <label htmlFor="filter-max" className="label">
                  Max ₹
                </label>
                <input
                  id="filter-max"
                  type="number"
                  name="maxPrice"
                  min="0"
                  value={filters.maxPrice}
                  onChange={handleFilterChange}
                  placeholder="Any"
                  aria-label="Maximum price"
                  className="input"
                />
              </div>
            </div>

            <div className="flex gap-2">
              <button type="submit" className="btn-primary flex-1 lg:flex-none">
                Search
              </button>
              <button
                type="button"
                onClick={handleClear}
                disabled={activeCount === 0}
                className="btn-ghost"
              >
                Clear filters
              </button>
            </div>
          </div>
        </form>

        <div className="mt-8 space-y-6">
          <Alert type="error" message={error} />

          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-snow">
              {filters.category ? `${filters.category} events` : 'All upcoming events'}
            </h2>
            {!loading && (
              <span className="text-sm text-muted">
                {events.length} {events.length === 1 ? 'event' : 'events'} found
              </span>
            )}
          </div>

          {loading ? (
            <EventGridSkeleton count={8} label="Loading upcoming events..." />
          ) : events.length === 0 ? (
            <div className="surface flex flex-col items-center px-6 py-16 text-center">
              <span className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-brand/15 text-lavender">
                <Icon name="search" className="h-8 w-8" />
              </span>
              <h3 className="mt-5 text-lg font-bold text-snow">No upcoming events found</h3>
              <p className="mt-1 max-w-sm text-sm text-muted">
                Try different keywords, pick another category or clear the active filters.
              </p>
              {activeCount > 0 && (
                <button type="button" onClick={handleClear} className="btn-ghost mt-5">
                  <Icon name="refresh" className="h-4 w-4" /> Clear filters
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {events.map((event, i) => (
                <EventCard key={event.id} event={event} index={i} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
