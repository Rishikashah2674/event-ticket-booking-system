import { Link } from 'react-router-dom';

export function LogoMark({ className = 'h-9 w-9' }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-xl bg-brand-gradient shadow-glow ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="h-[58%] w-[58%]" fill="white">
        <path d="M4 7.5A1.5 1.5 0 0 1 5.5 6h13A1.5 1.5 0 0 1 20 7.5v2a2.5 2.5 0 0 0 0 5v2a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 16.5v-2a2.5 2.5 0 0 0 0-5Z" />
      </svg>
    </span>
  );
}

export default function Logo({ to = '/', onClick }) {
  return (
    <Link
      to={to}
      onClick={onClick}
      aria-label="EventPass home"
      className="group flex items-center gap-2.5 text-xl font-extrabold tracking-tight text-snow"
    >
      <LogoMark />
      <span>
        Event<span className="text-gradient">Pass</span>
      </span>
    </Link>
  );
}
