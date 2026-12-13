import { useState, useEffect, useCallback } from 'react';
import {
  getEvents,
  createEvent,
  updateEvent,
  deleteEvent,
  addSeats,
} from '../services/eventService';
import { extractErrorMessage, formatCurrency, formatDateTime } from '../utils/formatters';
import Alert from '../components/Alert';
import Spinner from '../components/Spinner';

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

export default function AdminDashboardPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [formData, setFormData] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [seatTargetId, setSeatTargetId] = useState(null);
  const [additionalSeats, setAdditionalSeats] = useState('10');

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

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const resetForm = () => {
    setFormData(EMPTY_FORM);
    setEditingId(null);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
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

    if (!payload.name || !payload.eventCode || !payload.description || !payload.category || !payload.venue || !payload.date) {
      setError('All event fields are required');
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
      resetForm();
      await fetchEvents();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to save event'));
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (event) => {
    setEditingId(event.id);
    setFormData({
      name: event.name,
      eventCode: event.eventCode,
      description: event.description,
      category: event.category,
      venue: event.venue,
      date: event.date ? new Date(event.date).toISOString().slice(0, 16) : '',
      price: String(event.price),
      totalSeats: String(event.totalSeats),
    });
    setError('');
    setFeedback('');
  };

  const handleDelete = async (id) => {
    setError('');
    setFeedback('');
    try {
      await deleteEvent(id);
      setFeedback('Event deleted successfully.');
      setConfirmDeleteId(null);
      await fetchEvents();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to delete event'));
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

    try {
      await addSeats(id, qty);
      setFeedback(`Added ${qty} seats successfully.`);
      setSeatTargetId(null);
      setAdditionalSeats('10');
      await fetchEvents();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to add seats'));
    }
  };

  const totalCapacity = events.reduce((sum, ev) => sum + (ev.totalSeats || 0), 0);
  const totalAvailable = events.reduce((sum, ev) => sum + (ev.availableSeats || 0), 0);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Admin Dashboard</h1>
        <p className="mt-1 text-sm text-slate-600">
          Create, update, delete events, and manage seat capacity.
        </p>
      </div>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Upcoming Events
          </span>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{events.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Total Seat Capacity
          </span>
          <p className="mt-2 text-3xl font-extrabold text-indigo-600">{totalCapacity}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Available Seats
          </span>
          <p className="mt-2 text-3xl font-extrabold text-emerald-600">{totalAvailable}</p>
        </div>
      </section>

      <Alert type="error" message={error} />
      <Alert type="success" message={feedback} />

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            {editingId ? 'Edit Event' : 'Create New Event'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-sm font-semibold text-slate-600 hover:underline"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleFormSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleInputChange}
            placeholder="Event Name"
            aria-label="Event Name"
            className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
          <input
            type="text"
            name="eventCode"
            value={formData.eventCode}
            onChange={handleInputChange}
            placeholder="Event Code (e.g., TECH-2026)"
            aria-label="Event Code"
            className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
          <input
            type="text"
            name="category"
            value={formData.category}
            onChange={handleInputChange}
            placeholder="Category (e.g., Music, Technology)"
            aria-label="Category"
            className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
          <input
            type="text"
            name="venue"
            value={formData.venue}
            onChange={handleInputChange}
            placeholder="Venue"
            aria-label="Venue"
            className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
          <input
            type="datetime-local"
            name="date"
            value={formData.date}
            onChange={handleInputChange}
            aria-label="Event Date and Time"
            className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
          <div className="flex gap-3">
            <input
              type="number"
              name="price"
              min="0"
              step="0.01"
              value={formData.price}
              onChange={handleInputChange}
              placeholder="Price ($)"
              aria-label="Ticket Price"
              className="w-1/2 rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
            <input
              type="number"
              name="totalSeats"
              min="1"
              value={formData.totalSeats}
              onChange={handleInputChange}
              placeholder="Total Seats"
              aria-label="Total Seats"
              className="w-1/2 rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleInputChange}
            placeholder="Event Description"
            aria-label="Event Description"
            rows={2}
            className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none sm:col-span-2"
          />
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? 'Saving...' : editingId ? 'Update Event' : 'Create Event'}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-bold text-slate-900">Manage Events</h2>

        {loading ? (
          <Spinner label="Loading events..." />
        ) : events.length === 0 ? (
          <p className="text-sm text-slate-500">No upcoming events found.</p>
        ) : (
          <div className="space-y-3">
            {events.map((event) => (
              <div
                key={event.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 p-4 lg:flex-row lg:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-indigo-600">{event.eventCode}</span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                      {event.category}
                    </span>
                  </div>
                  <h3 className="mt-1 font-bold text-slate-900">{event.name}</h3>
                  <p className="text-xs text-slate-600">
                    {event.venue} • {formatDateTime(event.date)} • {formatCurrency(event.price)} •{' '}
                    <strong>
                      {event.availableSeats}/{event.totalSeats} seats
                    </strong>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => startEdit(event)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Edit
                  </button>

                  {seatTargetId === event.id ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="1"
                        aria-label="Additional seats"
                        value={additionalSeats}
                        onChange={(e) => setAdditionalSeats(e.target.value)}
                        className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddSeats(event.id)}
                        className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        Save Seats
                      </button>
                      <button
                        type="button"
                        onClick={() => setSeatTargetId(null)}
                        className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs text-slate-600"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSeatTargetId(event.id)}
                      className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                    >
                      Add Seats
                    </button>
                  )}

                  {confirmDeleteId === event.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleDelete(event.id)}
                        className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-600"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(event.id)}
                      className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
