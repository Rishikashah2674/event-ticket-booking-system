/**
 * Event imagery and category metadata.
 *
 * The Event model has no image field, so images are resolved on the client:
 *   1. by eventCode for the seeded sample events,
 *   2. by category keyword for any other event,
 *   3. otherwise from a pool of generic event photos, picked deterministically
 *      from the event id so different events get different images.
 * Every <img> also falls back to FALLBACK_IMAGE (an inline SVG) if a remote
 * image fails to load.
 *
 * All photos are from Unsplash (https://unsplash.com, Unsplash License).
 */

export const unsplash = (photoId, width = 800, height) =>
  `https://images.unsplash.com/photo-${photoId}?auto=format&fit=crop&q=75&w=${width}${
    height ? `&h=${height}` : ''
  }`;

export const PHOTOS = {
  heroConcert: '1470229722913-7c0e2dbbafd3',
  confetti: '1492684223066-81342ee5ff30',
  concertPhones: '1501281668745-f7f57925c3b4',
  concertColour: '1514525253161-7a46d19cd819',
  concertCrowd: '1533174072545-7a4b6ad7a6c3',
  comedyStage: '1585699324551-f6c309eedeca',
  microphone: '1516280440614-37939bbacd81',
  cricketStadium: '1540747913346-19e32dc3e97e',
  cricketBall: '1531415074968-036ba1b575da',
  conferenceCrowd: '1540575467063-178a50c2df87',
  conferenceStage: '1505373877841-8d25f7d46678',
  paintBrushes: '1513364776144-60967b0f800f',
  craftTable: '1452860606245-08befc0ff44b',
  dancer: '1547153760-18fc86324498',
  theatre: '1503095396549-807759245b35',
  startupTalk: '1556761175-5973dc0f32e7',
  conferenceHall: '1511578314322-379afb476865',
  grill: '1555939594-58d7cb561ad1',
  foodSpread: '1504674900247-0877df9cc836',
  liveGuitar: '1460723237483-7a6dc9d0b212',
};

export const CATEGORIES = [
  {
    name: 'Music',
    icon: 'music',
    tagline: 'Concerts & festivals',
    photo: PHOTOS.concertColour,
    keywords: ['music', 'concert', 'festival', 'gig', 'dj'],
  },
  {
    name: 'Comedy',
    icon: 'mic',
    tagline: 'Stand-up & improv',
    photo: PHOTOS.microphone,
    keywords: ['comedy', 'stand-up', 'standup', 'improv'],
  },
  {
    name: 'Sports',
    icon: 'trophy',
    tagline: 'Matches & leagues',
    photo: PHOTOS.cricketBall,
    keywords: ['sport', 'cricket', 'football', 'match', 'marathon'],
  },
  {
    name: 'Technology',
    icon: 'cpu',
    tagline: 'Summits & meetups',
    photo: PHOTOS.conferenceStage,
    keywords: ['tech', 'technology', 'developer', 'ai', 'conference'],
  },
  {
    name: 'Workshops',
    icon: 'brush',
    tagline: 'Learn something new',
    photo: PHOTOS.craftTable,
    keywords: ['workshop', 'class', 'masterclass', 'training'],
  },
  {
    name: 'Art & Culture',
    icon: 'palette',
    tagline: 'Theatre, dance & art',
    photo: PHOTOS.theatre,
    keywords: ['art', 'culture', 'cultural', 'theatre', 'dance', 'exhibition'],
  },
  {
    name: 'Business',
    icon: 'briefcase',
    tagline: 'Networking & expos',
    photo: PHOTOS.conferenceHall,
    keywords: ['business', 'startup', 'networking', 'expo', 'summit'],
  },
  {
    name: 'Food & Lifestyle',
    icon: 'utensils',
    tagline: 'Food fests & more',
    photo: PHOTOS.foodSpread,
    keywords: ['food', 'lifestyle', 'culinary', 'wine', 'carnival'],
  },
];

export const CATEGORY_NAMES = CATEGORIES.map((c) => c.name);

/** Images for the seeded sample events (see server/scripts/seedSampleEvents.js). */
const EVENT_CODE_PHOTOS = {
  'EP-MUSIC-ECHOES': PHOTOS.concertPhones,
  'EP-COMEDY-LOL': PHOTOS.comedyStage,
  'EP-SPORTS-ACC': PHOTOS.cricketStadium,
  'EP-TECH-FUTURE': PHOTOS.conferenceCrowd,
  'EP-WORK-CREATIVE': PHOTOS.paintBrushes,
  'EP-CULTURE-RANGOTSAV': PHOTOS.dancer,
  'EP-BIZ-STARTUP27': PHOTOS.startupTalk,
  'EP-FOOD-CARNIVAL': PHOTOS.grill,
};

const GENERIC_POOL = [
  PHOTOS.confetti,
  PHOTOS.concertCrowd,
  PHOTOS.liveGuitar,
  PHOTOS.heroConcert,
  PHOTOS.conferenceHall,
];

const hashString = (value = '') => {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash;
};

/** Find the category meta whose name or keywords match a free-text category. */
export const getCategoryMeta = (category = '') => {
  const value = String(category).toLowerCase().trim();
  if (!value) return null;
  return (
    CATEGORIES.find((c) => c.name.toLowerCase() === value) ||
    CATEGORIES.find((c) => c.keywords.some((k) => value.includes(k))) ||
    null
  );
};

export const getEventPhotoId = (event = {}) => {
  const code = String(event.eventCode || '').toUpperCase();
  if (EVENT_CODE_PHOTOS[code]) return EVENT_CODE_PHOTOS[code];

  const meta = getCategoryMeta(event.category);
  const seed = hashString(event.id || event.eventCode || event.name || '');
  if (meta) {
    // Alternate between the category photo and a generic photo so events in the
    // same category don't all look identical.
    return seed % 2 === 0 ? meta.photo : GENERIC_POOL[seed % GENERIC_POOL.length];
  }
  return GENERIC_POOL[seed % GENERIC_POOL.length];
};

export const getEventImage = (event, width = 800, height) =>
  unsplash(getEventPhotoId(event), width, height);

/** Split "Venue Name, City" into its parts. Venue is a single field in the API. */
export const splitVenue = (venue = '') => {
  const parts = String(venue)
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length < 2) return { place: parts[0] || '', city: '' };
  return { place: parts.slice(0, -1).join(', '), city: parts[parts.length - 1] };
};

/** Inline SVG used when a remote image fails to load. */
export const FALLBACK_IMAGE = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#2a1f5c"/>
        <stop offset="0.55" stop-color="#19192A"/>
        <stop offset="1" stop-color="#4a1630"/>
      </linearGradient>
      <radialGradient id="r" cx="0.3" cy="0.3" r="0.6">
        <stop offset="0" stop-color="#8057FF" stop-opacity="0.45"/>
        <stop offset="1" stop-color="#8057FF" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="800" height="500" fill="url(#g)"/>
    <rect width="800" height="500" fill="url(#r)"/>
    <path d="M330 200h140v34a22 22 0 0 0 0 44v34H330v-34a22 22 0 0 0 0-44z" fill="none" stroke="#BBA7FF" stroke-width="8" stroke-linejoin="round" opacity="0.7"/>
  </svg>`
)}`;
