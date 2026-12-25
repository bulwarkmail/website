// =============================================================================
// The support plans the site states: their prices, limits and inclusions.
// The plans page (/support), its calculator and the audience pages all read
// this file. Change a number here and it changes everywhere.
//
// Nothing is on sale yet, so every price here is a planned one and the pages
// say so.
//
// Bulwark is free software. A licence is a support subscription and never
// switches a feature on or off; nothing here may say otherwise.
// =============================================================================

export const PLANS_PAGE = {
  path: "/support",
  title: "Support plans",
  description:
    "Planned support subscriptions for Bulwark Webmail: early security notices, an LTS release line and support requests, with the planned prices and a free reminder for the start. Bulwark stays free software, and a licence never unlocks a feature.",
} as const;

/** The sign-up form on the plans page. */
export const SIGNUP_PATH = `${PLANS_PAGE.path}#sign-up`;

// -----------------------------------------------------------------------------
// The plans. All prices are in euros. Standard and the support add-on are net
// and per year. Community is per month, at an amount the buyer picks that
// includes VAT, and is paid monthly or yearly.
// -----------------------------------------------------------------------------

/** An account counts as an active user when it signed in within this many days. */
export const ACTIVE_USER_DAYS = 90;

export const COMMUNITY = {
  name: "Community",
  /** The smallest amount per month. The buyer can give more; paid yearly, it is twelve times the monthly amount. */
  minMonthly: 5,
  summary: "A way for individuals and small installs to support the project.",
  includes: ["Early security notices"],
} as const;

export const STANDARD = {
  name: "Standard",
  /** The smallest number of users a Standard licence is sold for. */
  minUsers: 100,
  /**
   * Graduated: each user is charged at the rate of the tier their number
   * falls in. The last tier has no upper end (`upTo: null`).
   */
  tiers: [
    { upTo: 100, perUser: 1.8 },
    { upTo: 500, perUser: 0.9 },
    { upTo: null, perUser: 0.48 },
  ] as { upTo: number | null; perUser: number }[],
  /** Above this number special conditions are available on request. */
  specialTermsAbove: 2500,
  /** The largest number the calculator works out a price for. */
  maxUsers: 100_000,
  summary: "Per active user, for organisations that run Bulwark for their people.",
  includes: [
    "Early security notices",
    "The LTS release line",
    "An optional listing as a supporter on this website",
  ],
} as const;

export const SUPPORT_ADDON = {
  name: "Support add-on",
  /**
   * Price by licence size. `requests` is the number included per year; null
   * means no fixed number. The last size has no upper end (`upTo: null`).
   */
  tiers: [
    { upTo: 100, price: 360, requests: 4 },
    { upTo: 500, price: 900, requests: 12 },
    { upTo: null, price: 2100, requests: null },
  ] as { upTo: number | null; price: number; requests: number | null }[],
  firstAnswer: "on the next working day (Monday to Friday)",
  summary: "Added to Standard: support requests sent from the admin console.",
} as const;

/** Applies to Standard and the support add-on. */
export const DISCOUNT = {
  percent: 50,
  who: "Non-profits, education and schools",
} as const;

export const LTS = {
  /** How long one LTS line is supported. */
  supportMonths: 12,
  /** How long it overlaps with the next line. */
  overlapMonths: 3,
} as const;

export const SPECIAL_TERMS_ABOVE = STANDARD.specialTermsAbove;
export const MAX_USERS = STANDARD.maxUsers;

// -----------------------------------------------------------------------------
// Prices
// -----------------------------------------------------------------------------

const count = (n: number) => n.toLocaleString("en-US");

/** "60 EUR"; cents only when the amount has them, or when asked for ("3.00 EUR"). */
export function formatEur(amount: number, cents = !Number.isInteger(amount)): string {
  const digits = cents ? 2 : 0;
  return `${amount.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })} EUR`;
}

export const formatUsers = count;

/** The number a licence is priced for: whole users, at least the Standard minimum. */
export function billedUsers(users: number): number {
  return Math.max(STANDARD.minUsers, Math.floor(users));
}

export type StandardLine = { from: number; to: number; users: number; perUser: number; amount: number };

/**
 * The yearly Standard price for a number of active users, tier by tier.
 * Null above the largest size a price is worked out for.
 */
export function standardPrice(users: number): { users: number; lines: StandardLine[]; total: number } | null {
  const billed = billedUsers(users);
  if (billed > MAX_USERS) return null;
  const lines: StandardLine[] = [];
  let from = 1;
  for (const tier of STANDARD.tiers) {
    if (billed < from) break;
    const to = tier.upTo === null ? billed : Math.min(billed, tier.upTo);
    const inTier = to - from + 1;
    lines.push({ from, to, users: inTier, perUser: tier.perUser, amount: inTier * tier.perUser });
    if (tier.upTo === null) break;
    from = tier.upTo + 1;
  }
  // Whole cents, so sums of 0.48 don't show floating-point dust.
  const total = Math.round(lines.reduce((sum, l) => sum + l.amount, 0) * 100) / 100;
  return { users: billed, lines, total };
}

/** The support add-on's tier for a number of active users. */
export function addonTier(users: number) {
  const billed = billedUsers(users);
  return SUPPORT_ADDON.tiers.find((t) => t.upTo === null || billed <= t.upTo) ?? null;
}

/** "Up to 500 users", or "More than 500 users" for the size without an upper end. */
export function addonSizeLabel(tier: { upTo: number | null }): string {
  if (tier.upTo !== null) return `Up to ${count(tier.upTo)} users`;
  const below = SUPPORT_ADDON.tiers[SUPPORT_ADDON.tiers.length - 2]?.upTo ?? 0;
  return `More than ${count(below)} users`;
}

/** "101 to 500", or "501 and more" for the tier without an upper end. */
export function tierRange(tiers: readonly { upTo: number | null }[], index: number): string {
  const from = index === 0 ? 1 : (tiers[index - 1].upTo ?? 0) + 1;
  const to = tiers[index].upTo;
  return to === null ? `${count(from)} and more` : `${count(from)} to ${count(to)}`;
}

/** A price with the discount for non-profits, education and schools. */
export function discounted(amount: number): number {
  return Math.round(amount * (100 - DISCOUNT.percent)) / 100;
}
