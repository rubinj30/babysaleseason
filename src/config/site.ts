export const SITE = {
  name: 'BabySaleSeason',
  tagline: 'Know when to buy premium baby gear, and when to wait.',
  description:
    'BabySaleSeason tracks prices on premium strollers, car seats, bassinets, monitors, high chairs and carriers, and tells you when they actually go on sale.',
  // TODO(owner): final domain. Also set SITE_URL env var at build time.
  url: 'https://babysaleseason.com',
  contactEmail: 'hello@babysaleseason.com', // Working inbox: Cloudflare Email Routing forwards to the owner's Gmail (confirmed Oct 17, 2026)
  newsletterName: 'Real baby-gear deals this week (and what to wait for)',
};

export const CATEGORIES = [
  { slug: 'strollers', name: 'Strollers', blurb: 'Full-size, compact and travel strollers', emoji: '🛞' },
  { slug: 'car-seats', name: 'Car seats', blurb: 'Infant, convertible and car-seat strollers', emoji: '🚗' },
  { slug: 'sleep', name: 'Bassinets & sleep', blurb: 'Smart bassinets, bedside sleepers, playards', emoji: '🌙' },
  { slug: 'monitors', name: 'Monitors', blurb: 'Video and wearable baby monitors', emoji: '📡' },
  { slug: 'high-chairs', name: 'High chairs', blurb: 'Grow-with-me and compact high chairs', emoji: '🥄' },
  { slug: 'feeding', name: 'Feeding', blurb: 'Formula makers, bottle washers, sterilizers', emoji: '🍼' },
  { slug: 'carriers', name: 'Carriers', blurb: 'Soft structured and newborn carriers', emoji: '🤱' },
] as const;

export type CategorySlug = (typeof CATEGORIES)[number]['slug'];
