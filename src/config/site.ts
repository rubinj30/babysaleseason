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
  { slug: 'strollers', name: 'Strollers', blurb: 'Full-size, compact and travel strollers', emoji: '🛞', seoTitle: 'Stroller sales & price tracker' },
  { slug: 'car-seats', name: 'Car seats', blurb: 'Infant, convertible and car-seat strollers', emoji: '🚗', seoTitle: 'Car seat sales & price tracker' },
  { slug: 'sleep', name: 'Bassinets & sleep', blurb: 'Smart bassinets, bedside sleepers, playards', emoji: '🌙', seoTitle: 'Bassinet & SNOO sales, price tracker' },
  { slug: 'monitors', name: 'Monitors', blurb: 'Video and wearable baby monitors', emoji: '📡', seoTitle: 'Baby monitor sales & price tracker' },
  { slug: 'high-chairs', name: 'High chairs', blurb: 'Grow-with-me and compact high chairs', emoji: '🥄', seoTitle: 'High chair sales & price tracker' },
  { slug: 'feeding', name: 'Feeding', blurb: 'Formula makers, bottle washers, sterilizers', emoji: '🍼', seoTitle: 'Formula maker & bottle washer sales' },
  { slug: 'carriers', name: 'Carriers', blurb: 'Soft structured and newborn carriers', emoji: '🤱', seoTitle: 'Baby carrier sales & price tracker' },
] as const;

export type CategorySlug = (typeof CATEGORIES)[number]['slug'];

// Step2 gift-guide products live under this slug so they get product pages, but it is not
// one of the seven baby-gear categories and must stay out of the category grid and Categories panel.
export const FIRST_GIFTS = {
  slug: 'first-gifts',
  name: 'First holiday & birthday gifts',
  path: '/first-holiday-birthday-gifts',
} as const;

export const isCoreCategory = (slug: string) => CATEGORIES.some((c) => c.slug === slug);
