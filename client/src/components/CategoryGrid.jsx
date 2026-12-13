import { Link } from 'react-router-dom';
import { CATEGORIES, unsplash } from '../utils/eventMedia';
import SmartImage from './SmartImage';
import Icon from './Icon';

export default function CategoryGrid({ counts = {} }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
      {CATEGORIES.map((category) => {
        const count = counts[category.name.toLowerCase()] || 0;
        return (
          <Link
            key={category.name}
            to={`/events?category=${encodeURIComponent(category.name)}`}
            className="group relative flex h-32 overflow-hidden rounded-2xl border border-line bg-card transition duration-300 hover:-translate-y-0.5 hover:border-brand/60 hover:shadow-glow sm:h-36"
          >
            <SmartImage
              src={unsplash(category.photo, 480, 300)}
              alt=""
              className="absolute inset-0 h-full w-full transition-transform duration-700 group-hover:scale-110"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-night via-night/70 to-night/20" />
            <div className="relative mt-auto flex w-full items-end justify-between gap-2 p-4">
              <div className="min-w-0">
                <span className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-lavender ring-1 ring-white/15 backdrop-blur-md transition group-hover:bg-brand group-hover:text-white">
                  <Icon name={category.icon} className="h-5 w-5" />
                </span>
                <p className="truncate text-sm font-bold text-snow sm:text-base">{category.name}</p>
                <p className="truncate text-xs text-muted">
                  {count > 0 ? `${count} upcoming` : category.tagline}
                </p>
              </div>
              <Icon
                name="arrowRight"
                className="h-4 w-4 shrink-0 -translate-x-1 text-lavender opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100"
              />
            </div>
          </Link>
        );
      })}
    </div>
  );
}
