import { formatCurrency, formatDateTime } from '../utils/formatters';

export default function EventCard({ event, onSelect }) {
  const isSoldOut = event.availableSeats <= 0;

  return (
    <article className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
            {event.category}
          </span>
          <span
            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              isSoldOut
                ? 'bg-rose-50 text-rose-700'
                : 'bg-emerald-50 text-emerald-700'
            }`}
          >
            {isSoldOut ? 'Sold Out' : `${event.availableSeats} seats left`}
          </span>
        </div>

        <h3 className="mt-3 text-lg font-bold text-slate-900">{event.name}</h3>
        <p className="mt-1 line-clamp-2 text-sm text-slate-600">{event.description}</p>

        <dl className="mt-4 space-y-1.5 text-xs text-slate-600">
          <div className="flex items-center justify-between">
            <dt className="font-medium text-slate-500">Date</dt>
            <dd className="font-semibold text-slate-800">{formatDateTime(event.date)}</dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="font-medium text-slate-500">Venue</dt>
            <dd className="font-semibold text-slate-800">{event.venue}</dd>
          </div>
        </dl>
      </div>

      <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-5 py-3.5">
        <div>
          <span className="block text-xs text-slate-500">Ticket Price</span>
          <span className="text-lg font-extrabold text-slate-900">
            {formatCurrency(event.price)}
          </span>
        </div>
        <button
          type="button"
          onClick={() => onSelect(event)}
          className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          {isSoldOut ? 'View Details' : 'Book Tickets'}
        </button>
      </div>
    </article>
  );
}
