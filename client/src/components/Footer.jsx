import { Link } from 'react-router-dom';
import { LogoMark } from './Logo';
import Icon from './Icon';
import { CATEGORIES } from '../utils/eventMedia';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="relative mt-24 overflow-hidden border-t border-line bg-ink">
      <div
        className="pointer-events-none absolute -top-32 left-1/2 h-64 w-[40rem] -translate-x-1/2 rounded-full bg-brand/10 blur-3xl"
        aria-hidden="true"
      />
      <div className="container-page relative grid grid-cols-1 gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-4">
          <div className="flex items-center gap-2.5 text-xl font-extrabold tracking-tight">
            <LogoMark />
            <span>
              Event<span className="text-gradient">Pass</span>
            </span>
          </div>
          <p className="max-w-xs text-sm leading-relaxed text-muted">
            Discover concerts, comedy, sports, summits and festivals near you — and book your
            seats in a few taps.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-snow">Explore</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-muted">
            <li>
              <Link to="/" className="transition hover:text-lavender">
                Home
              </Link>
            </li>
            <li>
              <Link to="/events" className="transition hover:text-lavender">
                All Events
              </Link>
            </li>
            <li>
              <Link to="/my-bookings" className="transition hover:text-lavender">
                My Bookings
              </Link>
            </li>
            <li>
              <Link to="/register" className="transition hover:text-lavender">
                Create an Account
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-snow">Categories</h3>
          <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm text-muted sm:grid-cols-1">
            {CATEGORIES.slice(0, 6).map((c) => (
              <li key={c.name}>
                <Link
                  to={`/events?category=${encodeURIComponent(c.name)}`}
                  className="transition hover:text-lavender"
                >
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-snow">Contact</h3>
          <ul className="mt-4 space-y-3 text-sm text-muted">
            <li className="flex items-start gap-2.5">
              <Icon name="pin" className="mt-0.5 h-4 w-4 shrink-0 text-lavender" />
              Ahmedabad, Gujarat, India
            </li>
            <li className="flex items-start gap-2.5">
              <Icon name="mail" className="mt-0.5 h-4 w-4 shrink-0 text-lavender" />
              support@eventpass.example
            </li>
            <li className="flex items-start gap-2.5">
              <Icon name="shield" className="mt-0.5 h-4 w-4 shrink-0 text-lavender" />
              Secure, JWT-protected bookings
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-line">
        <div className="container-page flex flex-col items-center justify-between gap-2 py-5 text-xs text-muted sm:flex-row">
          <p>© {year} EventPass — Event Ticket Booking System.</p>
          <p>
            Photography from{' '}
            <a
              href="https://unsplash.com"
              target="_blank"
              rel="noreferrer"
              className="text-lavender hover:underline"
            >
              Unsplash
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
