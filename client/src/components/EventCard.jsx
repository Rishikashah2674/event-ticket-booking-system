import { Link } from 'react-router-dom';
import { formatCurrency, formatTime, getDateParts, formatDate } from '../utils/formatters';
import { getEventImage, splitVenue } from '../utils/eventMedia';
import SmartImage from './SmartImage';
import Icon from './Icon';

export const getAvailability = (event) => {
  const available = Number(event.availableSeats) || 0;
  const total = Number(event.totalSeats) || 0;
  const soldOut = available <= 0;
  const ratio = total > 0 ? available / total : 0;
  return {
    soldOut,
    almostFull: !soldOut && (ratio <= 0.15 || available <= 10),
    label: soldOut ? 'Sold Out' : `${available} seats left`,
  };
};

export default function EventCard({ event, index = 0 }) {
  const { soldOut, almostFull, label } = getAvailability(event);
  const { day, month } = getDateParts(event.date);
  const { place, city } = splitVenue(event.venue);
  const detailsPath = `/events/${event.id}`;

  return (
    <article
      className="group relative flex animate-fade-up flex-col overflow-hidden rounded-2xl border border-line bg-card shadow-card transition duration-300 hover:-translate-y-1 hover:border-brand/50 hover:shadow-glow"
      style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}
    >
      <Link
        to={detailsPath}
        state={{ event }}
        tabIndex={-1}
        aria-hidden="true"
        className="relative block aspect-[16/10] overflow-hidden bg-ink"
      >
        <SmartImage
          src={getEventImage(event, 640, 400)}
          alt=""
          className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-card via-card/10 to-transparent" />

        <span className="badge absolute left-3 top-3 bg-night/70 text-lavender backdrop-blur-md">
          {event.category}
        </span>

        <div className="absolute bottom-3 left-3 flex h-14 w-12 flex-col items-center justify-center rounded-xl border border-white/10 bg-night/75 text-center backdrop-blur-md">
          <span className="text-lg font-extrabold leading-none text-snow">{day}</span>
          <span className="mt-0.5 text-[10px] font-bold tracking-wider text-coral">{month}</span>
        </div>
      </Link>

      <span
        className={`badge absolute right-3 top-3 backdrop-blur-md ${
          soldOut
            ? 'bg-coral/90 text-white'
            : almostFull
              ? 'bg-amber-400/90 text-night'
              : 'bg-emerald-400/15 text-emerald-300 ring-1 ring-emerald-400/30'
        }`}
      >
        {label}
      </span>

      <div className="flex flex-1 flex-col p-5 pt-3">
        <h3 className="line-clamp-2 text-lg font-bold leading-snug text-snow">
          <Link to={detailsPath} state={{ event }} className="transition hover:text-lavender">
            {event.name}
          </Link>
        </h3>

        <ul className="mt-3 space-y-1.5 text-sm text-muted">
          <li className="flex items-center gap-2">
            <Icon name="calendar" className="h-4 w-4 shrink-0 text-lavender" />
            <span className="truncate">
              {formatDate(event.date)} · {formatTime(event.date)}
            </span>
          </li>
          <li className="flex items-center gap-2">
            <Icon name="pin" className="h-4 w-4 shrink-0 text-lavender" />
            <span className="truncate">
              {place}
              {city && <span className="text-muted/70"> · {city}</span>}
            </span>
          </li>
        </ul>

        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <div>
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted">
              Tickets from
            </span>
            <span className="text-xl font-extrabold text-snow">{formatCurrency(event.price)}</span>
          </div>
          <Link
            to={detailsPath}
            state={{ event }}
            className={soldOut ? 'btn-ghost px-4 py-2' : 'btn-primary px-4 py-2'}
          >
            {soldOut ? 'View Details' : 'Book Tickets'}
          </Link>
        </div>
      </div>
    </article>
  );
}
