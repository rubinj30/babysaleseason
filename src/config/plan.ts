// The /plan timeline. Offsets are days relative to the due date (or birthday). Keep it short and calm.
// Safety-related timing cites AAP / NHTSA; everything else is general shopping guidance, not medical advice.
export type PlanSource = { title: string; url: string };
export type PlanStepDef = {
  id: string;
  title: string;
  why: string; // one or two calm sentences
  window: [number, number]; // [start, end] in days relative to the due date
  windowLabel: string; // human version of the window
  safety?: { text: string; sources: PlanSource[] };
  products: { slugs: string[]; take: number }[]; // picked by best current verdict within each group
  category: string; // "browse all" link
};

const AAP_CAR = { title: 'AAP (HealthyChildren.org): Car Seats, Information for Families', url: 'https://www.healthychildren.org/English/safety-prevention/on-the-go/Pages/Car-Safety-Seats-Information-for-Families.aspx' };
const NHTSA_CAR = { title: 'NHTSA: Car Seats and Booster Seats (free inspection stations)', url: 'https://www.nhtsa.gov/vehicle-safety/car-seats-and-booster-seats' };
const AAP_SLEEP = { title: "AAP (HealthyChildren.org): A Parent's Guide to Safe Sleep", url: 'https://www.healthychildren.org/English/ages-stages/baby/sleep/Pages/a-parents-guide-to-safe-sleep.aspx' };
const AAP_SOLIDS = { title: 'AAP (HealthyChildren.org): Starting Solid Foods', url: 'https://www.healthychildren.org/English/ages-stages/baby/feeding-nutrition/Pages/Starting-Solid-Foods.aspx' };

export const PLAN_STEPS: PlanStepDef[] = [
  {
    id: 'car-seat-stroller',
    title: 'Infant car seat + stroller',
    why: 'The one thing you truly need for day one is a car seat for the ride home. Picking the stroller at the same time makes sure the two click together.',
    window: [-120, -28],
    windowLabel: 'Ideally installed a month before your due date',
    safety: {
      text: 'The AAP says every baby should ride rear-facing from the very first ride home, and suggests having a certified car seat technician check your install before baby arrives. NHTSA lists free inspection stations.',
      sources: [AAP_CAR, NHTSA_CAR],
    },
    products: [{ slugs: ['uppababy-mesa-v3', 'nuna-pipa-aire-rx', 'cybex-aton-g-swivel', 'clek-liing', 'doona-plus'], take: 2 }, { slugs: ['uppababy-vista-v3', 'uppababy-cruz-v3', 'nuna-mixx-next', 'bugaboo-fox-5-renew'], take: 1 }],
    category: 'car-seats',
  },
  {
    id: 'sleep',
    title: 'A safe sleep space (and a monitor, if you want one)',
    why: "A bassinet or bedside sleeper next to your bed covers the first months. A monitor is a nice-to-have, not a must.",
    window: [-90, -14],
    windowLabel: 'Set up in the last few weeks before your due date',
    safety: {
      text: 'The AAP recommends room-sharing (not bed-sharing) for at least the first 6 months, on a firm, flat surface with nothing else in the sleep space. It also notes there\'s no evidence consumer heart-rate or oxygen monitors lower SIDS risk, so treat them as peace of mind, not protection.',
      sources: [AAP_SLEEP],
    },
    products: [{ slugs: ['halo-bassinest-swivel-3', 'happiest-baby-snoo', 'uppababy-remi', 'stokke-sleepi-mini'], take: 2 }, { slugs: ['nanit-pro', 'owlet-dream-sock', 'owlet-dream-duo-3', 'owlet-dream-sight'], take: 1 }],
    category: 'sleep',
  },
  {
    id: 'feeding',
    title: 'Feeding gear',
    why: "Bottles, a washer or sterilizer, maybe a formula maker. There's no rush: lots of parents wait to see how feeding actually goes before buying the big-ticket gadgets.",
    window: [-42, 28],
    windowLabel: 'From a few weeks before baby arrives to the first month',
    products: [{ slugs: ['baby-brezza-bottle-washer-pro', 'baby-brezza-sterilizer-dryer-advanced', 'baby-brezza-bottle-breastmilk-warmer', 'baby-brezza-formula-pro-advanced', 'baby-brezza-formula-pro-mini'], take: 3 }],
    category: 'feeding',
  },
  {
    id: 'carrier',
    title: 'A baby carrier',
    why: 'Handy from the newborn weeks on. Check that the carrier is rated from birth (or comes with a newborn insert) and follow its weight minimums.',
    window: [-42, 60],
    windowLabel: 'Anytime around birth through the first two months',
    products: [{ slugs: ['ergobaby-omni-classic', 'ergobaby-embrace', 'babybjorn-mini', 'babybjorn-harmony', 'ergobaby-omni-deluxe'], take: 3 }],
    category: 'carriers',
  },
  {
    id: 'high-chair',
    title: 'High chair',
    why: "You won't need it until solids start, so there's plenty of time to wait for a good price.",
    window: [120, 180],
    windowLabel: 'Around 4 to 6 months after birth',
    safety: {
      text: 'The AAP suggests starting solids around 6 months, once your baby can sit up in a high chair with good head control. Every baby is different, so ask your pediatrician.',
      sources: [AAP_SOLIDS],
    },
    products: [{ slugs: ['stokke-tripp-trapp', 'stokke-nomi', 'stokke-clikk', 'uppababy-ciro-v2', 'nuna-zaaz', 'bugaboo-giraffe'], take: 3 }],
    category: 'high-chairs',
  },
  {
    id: 'convertible-seat',
    title: 'Convertible car seat',
    why: 'The next car seat, for when your baby outgrows the infant seat. Many families switch somewhere around the first birthday.',
    window: [240, 365],
    windowLabel: 'Usually around 9 to 12 months, or when your baby nears the infant seat\'s limits',
    safety: {
      text: 'The AAP says to switch once your baby reaches the infant seat\'s height or weight limit (often 22–35 lb), then keep riding rear-facing in a convertible seat for as long as its limits allow, often 2 years or more.',
      sources: [AAP_CAR],
    },
    products: [{ slugs: ['nuna-rava-next', 'clek-foonf', 'uppababy-rove', 'nuna-exec-next', 'cybex-callisto-g-360'], take: 3 }],
    category: 'car-seats',
  },
];
