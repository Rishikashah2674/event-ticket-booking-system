import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  getEvents,
  createEvent,
  updateEvent,
  deleteEvent,
  addSeats,
} from '../services/eventService';
import { useAuth } from '../hooks/useAuth';
import {
  extractErrorMessage,
  formatCurrency,
  formatDate,
  formatTime,
  getTodayLocalDateString,
  toLocalDateTimeInput,
} from '../utils/formatters';
import { getEventImage } from '../utils/eventMedia';
import Alert from '../components/Alert';
import Icon from '../components/Icon';
import SmartImage from '../components/SmartImage';
import ConfirmDialog from '../components/ConfirmDialog';
import EventFormModal from '../components/EventFormModal';

const EMPTY_FORM = {
  name: '',
  eventCode: '',
  description: '',
  category: '',
  venue: '',
  date: '',
  price: '',
  totalSeats: '',
};

function StatCard({ icon, label, value, hint, accent = 'brand' }) {
  const accents = {
    brand: 'bg-brand/15 text-lavender',
    coral: 'bg-coral/15 text-coral',
    emerald: 'bg-emerald-400/15 text-emerald-300',
    amber: 'bg-amber-400/15 text-amber-300',
  };
  return (
    <div className="surface relative overflow-hidden p-5">
      <div className="flex items-start justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted">{label}</span>
        <span className={`inline-flex h-9 w-9 items-center justify-center rounded-xl ${accents[accent]}`}>
          <Icon name={icon} className="h-5 w-5" />
        </span>
      </div>
      <p className="mt-3 text-3xl font-extrabold tracking-tight text-snow">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [formError, setFormError] = useState('');
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [seatTargetId, setSeatTargetId] = useState(null);
  const [additionalSeats, setAdditionalSeats] = useState('10');
  const [savingSeats, setSavingSeats] = useState(false);

  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  const overviewRef = useRef(null);
  const eventsRef = useRef(null);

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

  const validateEventDate = (dateInput) => {
    if (!dateInput) return '';
    const datePart = String(dateInput).slice(0, 10);
    if (datePart < getTodayLocalDateString()) {
      return 'Event date cannot be in the past. Please select today or a future date.';
    }
    const parsed = new Date(dateInput);
    if (Number.isNaN(parsed.getTime()) || parsed <= new Date()) {
      return 'Event date and time must be in the future.';
    }
    return '';
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    if (name === 'date') {
      const dateErr = validateEventDate(value);
      setFormError(dateErr);
      const datePart = String(value).slice(0, 10);
      if (value && datePart < getTodayLocalDateString()) {
        setFormData((prev) => ({ ...prev, date: '' }));
        return;
      }
    }
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const closeForm = useCallback(() => {
    setFormOpen(false);
    setFormData(EMPTY_FORM);
    setEditingId(null);
    setFormError('');
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setFormData(EMPTY_FORM);
    setFormError('');
    setFormOpen(true);
  };

  const startEdit = (event) => {
    const localDateInput = toLocalDateTimeInput(event.date);
    setEditingId(event.id);
    setFormData({
      name: event.name,
      eventCode: event.eventCode,
      description: event.description,
      category: event.category,
      venue: event.venue,
      date: localDateInput,
      price: String(event.price),
      totalSeats: String(event.totalSeats),
    });
    setFormError(validateEventDate(localDateInput));
    setError('');
    setFeedback('');
    setFormOpen(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setError('');
    setFeedback('');

    const payload = {
      name: formData.name.trim(),
      eventCode: formData.eventCode.trim(),
      description: formData.description.trim(),
      category: formData.category.trim(),
      venue: formData.venue.trim(),
      date: formData.date ? new Date(formData.date).toISOString() : '',
      price: Number(formData.price),
      totalSeats: Number(formData.totalSeats),
    };

    if (
      !payload.name ||
      !payload.eventCode ||
      !payload.description ||
      !payload.category ||
      !payload.venue ||
      !payload.date ||
      String(formData.price).trim() === '' ||
      String(formData.totalSeats).trim() === ''
    ) {
      setFormError('All event fields are required');
      return;
    }

    const dateValidationError = validateEventDate(formData.date);
    if (dateValidationError) {
      setFormError(dateValidationError);
      return;
    }

    setSubmitting(true);
    try {
      if (editingId) {
        await updateEvent(editingId, payload);
        setFeedback('Event updated successfully.');
      } else {
        await createEvent(payload);
        setFeedback('Event created successfully.');
      }
      closeForm();
      await fetchEvents();
    } catch (err) {
      setFormError(extractErrorMessage(err, 'Failed to save event'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    setError('');
    setFeedback('');
    setDeleting(true);
    try {
      await deleteEvent(id);
      setFeedback('Event deleted successfully.');
      setConfirmDelete(null);
      await fetchEvents();
    } catch (err) {
      setConfirmDelete(null);
      setError(extractErrorMessage(err, 'Failed to delete event'));
    } finally {
      setDeleting(false);
    }
  };

  const handleAddSeats = async (id) => {
    setError('');
    setFeedback('');
    const qty = Number(additionalSeats);
    if (!Number.isInteger(qty) || qty < 1) {
      setError('Additional seats must be a positive integer');
      return;
    }

    setSavingSeats(true);
    try {
      await addSeats(id, qty);
      setFeedback(`Added ${qty} seats successfully.`);
      setSeatTargetId(null);
      setAdditionalSeats('10');
      await fetchEvents();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to add seats'));
    } finally {
      setSavingSeats(false);
    }
  };

  // Skeletons only on the first load; refreshes keep the current list on screen.
  const showLoading = loading && events.length === 0;

  // ---- Real metrics derived from GET /api/events (upcoming events) ----
  const totalCapacity = events.reduce((sum, ev) => sum + (ev.totalSeats || 0), 0);
  const totalAvailable = events.reduce((sum, ev) => sum + (ev.availableSeats || 0), 0);
  const seatsBooked = totalCapacity - totalAvailable;
  const occupancy = totalCapacity > 0 ? Math.round((seatsBooked / totalCapacity) * 100) : 0;
  const soldOutCount = events.filter((ev) => ev.availableSeats <= 0).length;

  const categoryBreakdown = useMemo(() => {
    const map = new Map();
    events.forEach((ev) => {
      const key = ev.category || 'Uncategorised';
      map.set(key, (map.get(key) || 0) + 1);
    });
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [events]);

  const categories = categoryBreakdown.map(([name]) => name);

  const filteredEvents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter((ev) => {
      const matchesQuery =
        !q ||
        [ev.name, ev.venue, ev.eventCode, ev.category].some((v) =>
          String(v || '').toLowerCase().includes(q)
        );
      const matchesCategory = !categoryFilter || ev.category === categoryFilter;
      return matchesQuery && matchesCategory;
    });
  }, [events, query, categoryFilter]);

  const scrollTo = (ref) => {
    ref.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  };

  const sideItems = [
    { label: 'Overview', icon: 'dashboard', onClick: () => scrollTo(overviewRef) },
    { label: 'Manage Events', icon: 'calendar', onClick: () => scrollTo(eventsRef) },
    { label: 'Create Event', icon: 'plus', onClick: openCreate },
  ];

  return (
    <div className="container-page py-8 lg:py-10">
      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        {/* Sidebar */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="surface p-3">
            <div className="hidden items-center gap-3 border-b border-line px-2 pb-4 pt-2 lg:flex">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-coral/15 text-coral">
                <Icon name="shield" className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-snow">{user?.name}</p>
                <p className="text-xs text-muted">Administrator</p>
              </div>
            </div>
            <nav
              className="flex gap-1 overflow-x-auto lg:mt-3 lg:flex-col"
              aria-label="Admin navigation"
            >
              {sideItems.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.onClick}
                  className="flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-muted transition hover:bg-brand/10 hover:text-snow"
                >
                  <Icon name={item.icon} className="h-4 w-4" />
                  {item.label}
                </button>
              ))}
              <Link
                to="/events"
                className="flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-muted transition hover:bg-brand/10 hover:text-snow"
              >
                <Icon name="compass" className="h-4 w-4" />
                View Public Site
              </Link>
            </nav>
          </div>
        </aside>

        {/* Main */}
        <div className="min-w-0 space-y-8">
          <div ref={overviewRef} className="flex flex-col justify-between gap-4 scroll-mt-24 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-coral">Admin</span>
              <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-snow">Admin Dashboard</h1>
              <p className="mt-1 text-sm text-muted">
                Create, update, delete events, and manage seat capacity.
              </p>
            </div>
            <button type="button" onClick={openCreate} className="btn-primary self-start sm:self-auto">
              <Icon name="plus" className="h-4 w-4" /> New Event
            </button>
          </div>

          <section className="grid grid-cols-2 gap-4 xl:grid-cols-4" aria-label="Overview statistics">
            <StatCard
              icon="calendar"
              label="Upcoming Events"
              value={showLoading ? '—' : events.length}
              hint={showLoading ? ' ' : `${soldOutCount} sold out`}
            />
            <StatCard
              icon="users"
              label="Total Capacity"
              value={showLoading ? '—' : totalCapacity.toLocaleString('en-IN')}
              hint="Seats across upcoming events"
              accent="amber"
            />
            <StatCard
              icon="ticket"
              label="Seats Booked"
              value={showLoading ? '—' : seatsBooked.toLocaleString('en-IN')}
              hint={showLoading ? ' ' : `${occupancy}% occupancy`}
              accent="coral"
            />
            <StatCard
              icon="seat"
              label="Available Seats"
              value={showLoading ? '—' : totalAvailable.toLocaleString('en-IN')}
              hint="Still open for booking"
              accent="emerald"
            />
          </section>

          {!showLoading && categoryBreakdown.length > 0 && (
            <section className="surface p-5">
              <h2 className="text-sm font-bold uppercase tracking-wider text-muted">
                Events by category
              </h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {categoryBreakdown.map(([name, count]) => (
                  <li key={name}>
                    <div className="flex justify-between text-sm">
                      <span className="text-snow">{name}</span>
                      <span className="text-muted">{count}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/5">
                      <div
                        className="h-full rounded-full bg-brand-gradient"
                        style={{ width: `${(count / events.length) * 100}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <Alert type="error" message={error} onDismiss={() => setError('')} />
          <Alert type="success" message={feedback} onDismiss={() => setFeedback('')} />

          <section ref={eventsRef} className="surface scroll-mt-24 overflow-hidden">
            <div className="flex flex-col gap-4 border-b border-line p-5 lg:flex-row lg:items-center lg:justify-between">
              <h2 className="text-lg font-bold text-snow">Manage Events</h2>
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative">
                  <Icon
                    name="search"
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                  />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search name, venue, code"
                    aria-label="Search managed events"
                    className="input py-2 pl-9 sm:w-64"
                  />
                </div>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  aria-label="Filter managed events by category"
                  className="input py-2 sm:w-48"
                >
                  <option value="">All categories</option>
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {showLoading ? (
              <div className="space-y-3 p-5" role="status" aria-label="Loading events...">
                <span className="sr-only">Loading events...</span>
                {[0, 1, 2].map((i) => (
                  <div key={i} className="flex items-center gap-4">
                    <div className="skeleton h-14 w-20 rounded-lg" />
                    <div className="flex-1 space-y-2">
                      <div className="skeleton h-4 w-1/3 rounded-full" />
                      <div className="skeleton h-3 w-1/2 rounded-full" />
                    </div>
                  </div>
                ))}
              </div>
            ) : events.length === 0 ? (
              <div className="flex flex-col items-center p-12 text-center">
                <p className="text-sm text-muted">No upcoming events found.</p>
                <button type="button" onClick={openCreate} className="btn-primary mt-4">
                  <Icon name="plus" className="h-4 w-4" /> Create your first event
                </button>
              </div>
            ) : filteredEvents.length === 0 ? (
              <p className="p-10 text-center text-sm text-muted">No events match your filters.</p>
            ) : (
              <>
                <div className="hidden grid-cols-[minmax(0,2.6fr)_minmax(0,1.3fr)_80px_minmax(0,0.9fr)_auto] gap-4 border-b border-line px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted xl:grid">
                  <span>Event</span>
                  <span>Date & Venue</span>
                  <span>Price</span>
                  <span>Seats</span>
                  <span className="text-right">Actions</span>
                </div>
                <ul className="divide-y divide-line">
                  {filteredEvents.map((event) => {
                    const pct =
                      event.totalSeats > 0
                        ? Math.round((event.availableSeats / event.totalSeats) * 100)
                        : 0;
                    return (
                      <li
                        key={event.id}
                        className="grid gap-4 p-5 transition hover:bg-white/[0.02] xl:grid-cols-[minmax(0,2.6fr)_minmax(0,1.3fr)_80px_minmax(0,0.9fr)_auto] xl:items-center"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-ink">
                            <SmartImage src={getEventImage(event, 200, 140)} alt="" className="h-full w-full" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-bold text-lavender">{event.eventCode}</span>
                              <span className="badge bg-white/5 text-muted">{event.category}</span>
                            </div>
                            <h3 className="mt-1 line-clamp-2 font-bold leading-snug text-snow" title={event.name}>{event.name}</h3>
                          </div>
                        </div>

                        <div className="min-w-0 text-sm">
                          <p className="text-snow">
                            {formatDate(event.date)} · {formatTime(event.date)}
                          </p>
                          <p className="truncate text-xs text-muted">{event.venue}</p>
                        </div>

                        <p className="text-sm font-bold text-snow">{formatCurrency(event.price)}</p>

                        <div className="text-sm">
                          <p className="text-snow">
                            <strong>{event.availableSeats}</strong>
                            <span className="text-muted">/{event.totalSeats} seats</span>
                          </p>
                          <div className="mt-1.5 h-1.5 w-full max-w-[160px] overflow-hidden rounded-full bg-white/5">
                            <div
                              className={`h-full rounded-full ${
                                pct === 0 ? 'bg-coral' : pct <= 15 ? 'bg-amber-400' : 'bg-emerald-400'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 xl:justify-end">
                          <button
                            type="button"
                            onClick={() => startEdit(event)}
                            className="btn-ghost px-3 py-1.5 text-xs"
                          >
                            <Icon name="edit" className="h-3.5 w-3.5" />
                            Edit
                          </button>

                          {seatTargetId === event.id ? (
                            <div className="flex items-center gap-1.5 rounded-xl border border-emerald-400/30 bg-emerald-400/5 p-1">
                              <input
                                type="number"
                                min="1"
                                aria-label="Additional seats"
                                value={additionalSeats}
                                onChange={(e) => setAdditionalSeats(e.target.value)}
                                className="w-16 rounded-lg border border-line bg-ink px-2 py-1 text-xs text-snow focus:border-brand focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => handleAddSeats(event.id)}
                                disabled={savingSeats}
                                className="rounded-lg bg-emerald-500 px-2.5 py-1.5 text-xs font-semibold text-night transition hover:bg-emerald-400 disabled:opacity-60"
                              >
                                {savingSeats ? 'Saving...' : 'Save Seats'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setSeatTargetId(null)}
                                className="rounded-lg px-2 py-1.5 text-xs text-muted hover:text-snow"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setSeatTargetId(event.id)}
                              className="btn border border-emerald-400/30 bg-emerald-400/10 px-3 py-1.5 text-xs text-emerald-300 hover:bg-emerald-400/20"
                            >
                              <Icon name="plus" className="h-3.5 w-3.5" />
                              Add Seats
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setConfirmDelete(event)}
                            className="btn border border-coral/30 bg-coral/10 px-3 py-1.5 text-xs text-coral hover:bg-coral/20"
                          >
                            <Icon name="trash" className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </section>
        </div>
      </div>

      <EventFormModal
        open={formOpen}
        editing={Boolean(editingId)}
        formData={formData}
        onChange={handleInputChange}
        onSubmit={handleFormSubmit}
        onClose={closeForm}
        submitting={submitting}
        error={formError}
      />

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="Delete this event?"
        description={
          confirmDelete
            ? `"${confirmDelete.name}" will be permanently removed. Events with existing bookings cannot be deleted.`
            : ''
        }
        confirmLabel="Confirm Delete"
        busy={deleting}
        busyLabel="Deleting..."
        onConfirm={() => confirmDelete && handleDelete(confirmDelete.id)}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
