/**
 * Seed sample events into the DEVELOPMENT database.
 *
 * Usage (from the server folder):
 *   npm run seed:events            -> insert any missing sample events
 *   npm run seed:events -- --dry-run  -> inspect only, write nothing
 *
 * Safety:
 *   - Refuses to run when NODE_ENV is "test" or "production".
 *   - Refuses to run if MONGODB_URI equals MONGODB_URI_TEST.
 *   - Never deletes or overwrites events: it only inserts events whose
 *     eventCode does not already exist ($setOnInsert upsert), so it is idempotent.
 *   - Never prints the connection string.
 */
const mongoose = require('mongoose');
const env = require('../src/config/env');
const { connectDB, disconnectDB } = require('../src/config/db');
const Event = require('../src/models/Event');

const DRY_RUN = process.argv.includes('--dry-run');

/**
 * Build a future date at a given IST (UTC+05:30) wall-clock time.
 * Dates are relative to "now" so the seed always produces upcoming events.
 */
const istDateFromNow = (daysFromNow, hour, minute = 0) => {
  const base = new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);
  // Calendar day in IST
  const ist = new Date(base.getTime() + 330 * 60 * 1000);
  const y = ist.getUTCFullYear();
  const m = ist.getUTCMonth();
  const d = ist.getUTCDate();
  // Convert IST wall-clock time back to UTC
  return new Date(Date.UTC(y, m, d, hour, minute) - 330 * 60 * 1000);
};

const SAMPLE_EVENTS = [
  {
    name: 'Echoes Music Festival',
    eventCode: 'EP-MUSIC-ECHOES',
    category: 'Music',
    venue: 'GMDC Ground, Ahmedabad',
    date: istDateFromNow(21, 17, 0),
    price: 1499,
    totalSeats: 800,
    description:
      'A full evening of live indie, electronic and Bollywood-fusion acts across two stages, with immersive light shows, food trucks and a sunset opening set. Gates open 4:30 PM; show runs 5:00 PM – 11:00 PM.',
  },
  {
    name: 'Laugh Out Loud Stand-up Night',
    eventCode: 'EP-COMEDY-LOL',
    category: 'Comedy',
    venue: 'The Comedy Factory, Ahmedabad',
    date: istDateFromNow(9, 20, 0),
    price: 599,
    totalSeats: 180,
    description:
      'Four of Gujarat\'s sharpest stand-up comedians take the mic for a night of observational humour, crowd work and brand-new material. Recommended for ages 16+. Show runs 8:00 PM – 10:00 PM.',
  },
  {
    name: 'Ahmedabad Cricket Championship',
    eventCode: 'EP-SPORTS-ACC',
    category: 'Sports',
    venue: 'Narendra Modi Stadium, Ahmedabad',
    date: istDateFromNow(30, 14, 0),
    price: 799,
    totalSeats: 2000,
    description:
      'The final of the inter-city T20 championship under lights. Expect big hits, a packed stadium atmosphere and a post-match trophy ceremony. Match runs 2:00 PM – 6:30 PM.',
  },
  {
    name: 'FutureTech Innovation Summit',
    eventCode: 'EP-TECH-FUTURE',
    category: 'Technology',
    venue: 'Gujarat University Convention Centre, Ahmedabad',
    date: istDateFromNow(35, 9, 30),
    price: 2499,
    totalSeats: 500,
    description:
      'A one-day summit on AI, cloud and climate tech with keynotes from industry leaders, hands-on product demos and curated networking sessions for developers and founders. Runs 9:30 AM – 6:00 PM.',
  },
  {
    name: 'Creative Minds Design Workshop',
    eventCode: 'EP-WORK-CREATIVE',
    category: 'Workshops',
    venue: 'The Design Loft, Sindhu Bhavan Road, Ahmedabad',
    date: istDateFromNow(14, 11, 0),
    price: 999,
    totalSeats: 40,
    description:
      'A practical, small-batch workshop covering visual design fundamentals, colour theory and rapid prototyping. All materials are provided; bring a laptop. Runs 11:00 AM – 4:00 PM.',
  },
  {
    name: 'Rangotsav Cultural Festival',
    eventCode: 'EP-CULTURE-RANGOTSAV',
    category: 'Art & Culture',
    venue: 'Sanskar Kendra, Paldi, Ahmedabad',
    date: istDateFromNow(25, 18, 0),
    price: 349,
    totalSeats: 600,
    description:
      'Celebrate the colours of Gujarat with garba and folk dance performances, classical music, a handicraft bazaar and live art installations. Runs 6:00 PM – 10:30 PM.',
  },
  {
    name: 'Startup Connect 2027',
    eventCode: 'EP-BIZ-STARTUP27',
    category: 'Business',
    venue: 'Hyatt Regency, Ashram Road, Ahmedabad',
    date: istDateFromNow(45, 10, 0),
    price: 1999,
    totalSeats: 300,
    description:
      'Meet founders, investors and mentors at a full-day startup meetup with pitch sessions, investor panels and structured one-on-one networking. Runs 10:00 AM – 5:00 PM.',
  },
  {
    name: 'Ahmedabad Food Carnival',
    eventCode: 'EP-FOOD-CARNIVAL',
    category: 'Food & Lifestyle',
    venue: 'Sabarmati Riverfront Event Centre, Ahmedabad',
    date: istDateFromNow(18, 16, 0),
    price: 299,
    totalSeats: 1200,
    description:
      'Over 60 food stalls serving street food, regional thalis and global cuisine, plus live cooking demos, music and a dessert lane. Runs 4:00 PM – 11:00 PM.',
  },
];

const assertSafeEnvironment = () => {
  const nodeEnv = (process.env.NODE_ENV || 'development').toLowerCase();
  if (nodeEnv === 'test' || nodeEnv === 'production') {
    throw new Error(`Refusing to seed: NODE_ENV is "${nodeEnv}". Seeding is for development only.`);
  }
  if (!process.env.MONGODB_URI) {
    throw new Error('Refusing to seed: MONGODB_URI is not set in server/.env.');
  }
  if (process.env.MONGODB_URI_TEST && process.env.MONGODB_URI === process.env.MONGODB_URI_TEST) {
    throw new Error('Refusing to seed: MONGODB_URI points to the same database as MONGODB_URI_TEST.');
  }
};

const run = async () => {
  assertSafeEnvironment();

  await connectDB();
  const dbName = mongoose.connection.db.databaseName;
  if (/test/i.test(dbName)) {
    throw new Error(`Refusing to seed: database name "${dbName}" looks like a test database.`);
  }

  console.log(`Connected to development database: "${dbName}"${DRY_RUN ? ' (dry run)' : ''}`);
  const existingCount = await Event.countDocuments();
  console.log(`Events currently in database: ${existingCount}`);

  const codes = SAMPLE_EVENTS.map((e) => e.eventCode);
  const existing = await Event.find({ eventCode: { $in: codes } }, 'eventCode').lean();
  const existingCodes = new Set(existing.map((e) => e.eventCode));

  let inserted = 0;
  for (const sample of SAMPLE_EVENTS) {
    if (existingCodes.has(sample.eventCode)) {
      console.log(`  skip    ${sample.eventCode} (already exists)`);
      continue;
    }
    if (DRY_RUN) {
      console.log(`  would insert ${sample.eventCode} - ${sample.name}`);
      continue;
    }
    // Validate against the schema before writing.
    const doc = new Event({ ...sample, availableSeats: sample.totalSeats });
    await doc.validate();
    const result = await Event.updateOne(
      { eventCode: sample.eventCode },
      { $setOnInsert: doc.toObject() },
      { upsert: true }
    );
    if (result.upsertedCount === 1) {
      inserted += 1;
      console.log(`  insert  ${sample.eventCode} - ${sample.name} (${sample.date.toISOString()})`);
    } else {
      console.log(`  skip    ${sample.eventCode} (created concurrently)`);
    }
  }

  const finalCount = await Event.countDocuments();
  console.log(
    DRY_RUN
      ? 'Dry run complete. Nothing was written.'
      : `Done. Inserted ${inserted} event(s). Events now in database: ${finalCount}`
  );
};

run()
  .catch((error) => {
    console.error('Seed failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDB();
  });

