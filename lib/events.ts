export const CONTACT_EMAIL = "fresnoalumni@sigmachi.com";

export type EventDay = {
  /** Schedule heading, e.g. "Thursday · February 25" */
  heading: string;
  /** Flyer date, e.g. "Thursday, February 25, 2027" */
  long: string;
  /** Order summary date, e.g. "Thu, Feb 25" */
  short: string;
};

const THU: EventDay = {
  heading: "Thursday · February 25",
  long: "Thursday, February 25, 2027",
  short: "Thu, Feb 25",
};
const FRI: EventDay = {
  heading: "Friday · February 26",
  long: "Friday, February 26, 2027",
  short: "Fri, Feb 26",
};
const SAT: EventDay = {
  heading: "Saturday · February 27",
  long: "Saturday, February 27, 2027",
  short: "Sat, Feb 27",
};
const SUN: EventDay = {
  heading: "Sunday · February 28",
  long: "Sunday, February 28, 2027",
  short: "Sun, Feb 28",
};

export type ReunionEvent = {
  slug: string;
  day: EventDay;
  time: string;
  name: string;
  venue: string;
  /** Line under the event name, e.g. "at Pardini’s" */
  flyerSubtitle: string;
  /** null until confirmed; the site shows [VENUE ADDRESS] */
  address: string | null;
  /** null until written; the site shows a bracketed placeholder */
  description: string | null;
  /**
   * Price in cents, e.g. 12500 for $125.
   * 0 = free RSVP. null = not decided yet (the button is disabled).
   */
  priceCents: number | null;
  /** Paid events only: also offer a couple ticket at this total price. */
  couplePriceCents?: number;
  /** Free RSVP events only: cash due at the door. Shown to people, never charged online. */
  doorPriceCents?: number;
  /** Free RSVP events only: guests pay for their own orders at the venue. */
  noHost?: boolean;
  /** Leaves the event off the schedule. Anyone with the link can still open it. */
  hidden?: boolean;
};

export const events: ReunionEvent[] = [
  {
    slug: "family-night",
    day: THU,
    time: "4–8 PM",
    name: "Family Night",
    venue: "Downing Planetarium, Fresno State",
    flyerSubtitle: "at Downing Planetarium",
    address: "5320 N Maple Ave, Fresno, CA",
    description: null,
    priceCents: 0,
  },
  {
    slug: "golf",
    day: FRI,
    time: "Noon",
    name: "Golf Tournament",
    venue: "Dragonfly Golf Club, Madera",
    flyerSubtitle: "at Dragonfly Golf Club",
    address: "43369 Ave 12, Madera, CA",
    description: null,
    priceCents: 10000,
  },
  {
    slug: "opening-reception",
    day: FRI,
    time: "5–8 PM",
    name: "Opening Reception",
    venue: "Smittcamp Alumni House",
    flyerSubtitle: "at Smittcamp Alumni House",
    address: "2625 E. Matoian Way (SH 124), Fresno, CA",
    description: null,
    priceCents: 0,
  },
  {
    slug: "holdem",
    day: FRI,
    time: "8 PM",
    name: "Texas Hold’em Tournament",
    venue: "ΣΧ house",
    flyerSubtitle: "at the ΣΧ house",
    address: "1456 E Bulldog Lane, Fresno, CA",
    description: null,
    priceCents: 0,
    doorPriceCents: 20000,
  },
  {
    slug: "bowling",
    day: SAT,
    time: "11 AM–2 PM",
    name: "Bowling Tournament",
    venue: "Bulldog Bowl",
    flyerSubtitle: "at Bulldog Bowl",
    address: "5280 N Jackson Ave, Fresno, CA",
    description: null,
    priceCents: 0,
  },
  {
    slug: "cocktail-reception",
    day: SAT,
    time: "4–6 PM",
    name: "Cocktail Reception",
    venue: "The Red Room",
    flyerSubtitle: "at The Red Room",
    address: "2257 W Shaw Ave, Fresno, CA",
    description: null,
    priceCents: 0,
    noHost: true,
  },
  {
    slug: "formal-dinner",
    day: SAT,
    time: "6 PM",
    name: "Formal Dinner Party",
    venue: "Pardini’s",
    flyerSubtitle: "at Pardini’s",
    address: "2257 W Shaw Ave, Fresno, CA",
    description: null,
    priceCents: 10000,
    couplePriceCents: 20000,
  },
  {
    slug: "departure-brunch",
    day: SUN,
    time: "10 AM–1 PM",
    name: "Departure Brunch",
    venue: "ΣΧ house",
    flyerSubtitle: "at the ΣΧ house",
    address: "1456 E Bulldog Lane, Fresno, CA",
    description: null,
    priceCents: 0,
  },
  // Temporary: for trying a real purchase. 50 cents is Stripe's minimum charge.
  {
    slug: "test-purchase",
    day: SUN,
    time: "Test only",
    name: "Test Purchase",
    venue: "Not a real event",
    flyerSubtitle: "not a real event",
    address: "No address",
    description: "This page is for testing payments. Please don’t buy this ticket.",
    priceCents: 50,
    hidden: true,
  },
];

export function getEvent(slug: unknown): ReunionEvent | undefined {
  return events.find((event) => event.slug === slug);
}

export type EventKind = "paid" | "free" | "undecided";

export function eventKind({ priceCents }: Pick<ReunionEvent, "priceCents">): EventKind {
  if (priceCents === null) return "undecided";
  return priceCents === 0 ? "free" : "paid";
}

export type TicketType = "single" | "couple";

/** The online price of a ticket, or null if the event doesn't sell that type. */
export function ticketPrice(event: ReunionEvent, type: TicketType): number | null {
  if (!event.priceCents) return null;
  return type === "couple" ? (event.couplePriceCents ?? null) : event.priceCents;
}

export function formatPrice(priceCents: number | null): string {
  if (priceCents === null) return "[$PRICE]";
  const dollars = priceCents / 100;
  return `$${Number.isInteger(dollars) ? dollars : dollars.toFixed(2)}`;
}
