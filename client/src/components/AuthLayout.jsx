import { LogoMark } from './Logo';
import SmartImage from './SmartImage';
import Icon from './Icon';
import { unsplash } from '../utils/eventMedia';

const HIGHLIGHTS = [
  { icon: 'ticket', text: 'Book seats instantly with real-time availability' },
  { icon: 'calendar', text: 'Keep every upcoming plan in one place' },
  { icon: 'shield', text: 'Cancel eligible bookings any time before the show' },
];

/**
 * Split-screen layout for the login and registration pages.
 */
export default function AuthLayout({ photo, eyebrow, headline, children }) {
  return (
    <div className="container-page py-10 lg:py-14">
      <div className="mx-auto grid max-w-6xl overflow-hidden rounded-3xl border border-line bg-ink shadow-card lg:grid-cols-2">
        <div className="relative hidden min-h-[620px] lg:block">
          <SmartImage src={unsplash(photo, 1000, 1300)} alt="" loading="eager" className="absolute inset-0 h-full w-full" />
          <div className="absolute inset-0 bg-gradient-to-br from-brand/50 via-night/70 to-night" />
          <div className="absolute inset-0 bg-gradient-to-t from-night via-night/30 to-transparent" />

          <div className="relative flex h-full flex-col justify-between p-10">
            <div className="flex items-center gap-2.5 text-xl font-extrabold tracking-tight text-snow">
              <LogoMark />
              <span>
                Event<span className="text-gradient">Pass</span>
              </span>
            </div>

            <div>
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-coral">{eyebrow}</span>
              <p className="mt-3 text-3xl font-extrabold leading-tight text-snow xl:text-4xl">{headline}</p>
              <ul className="mt-8 space-y-3">
                {HIGHLIGHTS.map((item) => (
                  <li key={item.text} className="glass flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-snow/90">
                    <Icon name={item.icon} className="h-5 w-5 shrink-0 text-lavender" />
                    {item.text}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="relative flex items-center p-6 sm:p-10 lg:p-12">
          <div
            className="pointer-events-none absolute right-0 top-0 h-56 w-56 rounded-full bg-brand/15 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative mx-auto w-full max-w-md">{children}</div>
        </div>
      </div>
    </div>
  );
}
