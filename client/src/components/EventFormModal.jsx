import { useEffect } from 'react';
import { CATEGORY_NAMES } from '../utils/eventMedia';
import { getMinEventDateTimeInput } from '../utils/formatters';
import Icon from './Icon';

/**
 * Create / edit form for events (admin only). Field names match the Event API.
 */
export default function EventFormModal({
  open,
  editing,
  formData,
  onChange,
  onSubmit,
  onClose,
  submitting,
  error,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && !submitting && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, submitting, onClose]);

  if (!open) return null;

  const field = (name, label, props = {}) => (
    <div className={props.wrapperClass || ''}>
      <label htmlFor={`event-${name}`} className="label">
        {label}
      </label>
      <input
        id={`event-${name}`}
        name={name}
        value={formData[name]}
        onChange={onChange}
        aria-label={props.ariaLabel || label}
        className="input"
        {...props.input}
      />
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-form-title"
    >
      <div className="w-full max-w-2xl animate-fade-up rounded-t-3xl border border-line bg-ink shadow-card sm:rounded-3xl">
        <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-5">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-coral">
              {editing ? 'Update listing' : 'New listing'}
            </span>
            <h2 id="event-form-title" className="mt-1 text-xl font-bold text-snow">
              {editing ? 'Edit Event' : 'Create New Event'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close form"
            className="rounded-xl p-2 text-muted transition hover:bg-white/5 hover:text-snow"
          >
            <Icon name="close" className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="grid max-h-[75vh] grid-cols-1 gap-4 overflow-y-auto px-6 py-6 sm:grid-cols-2">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-coral/40 bg-coral/10 px-4 py-3 text-sm font-medium text-[#FFC2CF] sm:col-span-2"
            >
              <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0 text-coral" />
              {error}
            </div>
          )}

          {field('name', 'Event Name', {
            wrapperClass: 'sm:col-span-2',
            input: { type: 'text', placeholder: 'e.g. Echoes Music Festival' },
          })}
          {field('eventCode', 'Event Code', {
            input: { type: 'text', placeholder: 'e.g. TECH-2027' },
          })}
          {field('category', 'Category', {
            input: { type: 'text', placeholder: 'Pick or type a category', list: 'event-category-options' },
          })}
          <datalist id="event-category-options">
            {CATEGORY_NAMES.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
          {field('venue', 'Venue', {
            wrapperClass: 'sm:col-span-2',
            input: { type: 'text', placeholder: 'Venue name, City' },
          })}
          {field('date', 'Date & Time', {
            ariaLabel: 'Event Date and Time',
            input: { type: 'datetime-local', min: getMinEventDateTimeInput() },
          })}
          <div className="grid grid-cols-2 gap-3">
            {field('price', 'Price (₹)', {
              ariaLabel: 'Ticket Price',
              input: { type: 'number', min: '0', step: '0.01', placeholder: '0' },
            })}
            {field('totalSeats', 'Total Seats', {
              input: { type: 'number', min: '1', placeholder: '100' },
            })}
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="event-description" className="label">
              Description
            </label>
            <textarea
              id="event-description"
              name="description"
              value={formData.description}
              onChange={onChange}
              placeholder="What should attendees know? Include timings, line-up, age limits..."
              aria-label="Event Description"
              rows={4}
              className="input resize-y"
            />
          </div>
          {editing && (
            <p className="text-xs text-muted sm:col-span-2">
              Changing total seats keeps already-booked seats reserved; available seats are recalculated.
            </p>
          )}

          <div className="flex flex-col-reverse gap-2 pt-2 sm:col-span-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={onClose} disabled={submitting} className="btn-ghost">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Saving...' : editing ? 'Update Event' : 'Create Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
