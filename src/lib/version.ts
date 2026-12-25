/**
 * Which Stalwart versions Bulwark works with. The pages in src import these;
 * docs markdown spells the versions out. public/press/README.md is
 * served as it is, so it does too.
 */

/** The oldest Stalwart the current Bulwark and Bulwark Lite work with. */
export const STALWART_MIN = "1.0.3";

/** The last release for older Stalwart: 0.16.6 or newer, and 1.0.0 to 1.0.2. Its Docker tag 1.22 is the same image. */
export const BULWARK_FOR_OLDER_STALWART = "1.22.3";

/** The docs page on moving an older server. */
export const STALWART_UPGRADE_PATH = "/docs/deployment/updating/stalwart-1-0";

/**
 * The first Bulwark release that works with Stalwart 1.0. Docs markdown
 * writes the token {{BULWARK_VERSION}}, which lib/docs.ts replaces with this
 * value.
 */
export const FIRST_BULWARK_FOR_STALWART_1 = "1.18.0";

/**
 * Sorts version numbers newest first, by number and not by date: a fix for an
 * older line (1.22.3) can come out after a newer release (1.25.1).
 */
export function newestVersionFirst(a: string, b: string): number {
  const [x, y] = [a, b].map((v) => v.split(/[.+-]/).slice(0, 3).map(Number));
  return y[0] - x[0] || y[1] - x[1] || y[2] - x[2];
}
