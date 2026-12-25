// Docs pages that moved. An entry here is for good: released versions of
// Bulwark, the apps and other sites link to the old addresses. Point an entry
// at the page's address today, never at another old one, so nobody is sent
// twice. src/lib/docs-links.test.mjs checks both.

/** Old page -> new page, without /docs. A value that starts with "/" is a page of the main site. */
export const MOVED_PAGES: Record<string, string> = {
  "branding": "/brand",
  "branding/guidelines": "/brand",
  // The address the admin console's Licence page and the shop link to.
  "licensing": "guides/licensing",
  "getting-started/configuration/stalwart-setup": "getting-started/stalwart-setup",
  // Addresses in the README files of the plugins, themes and extensions-directory repositories.
  "customization/themes": "guides/customization",
  "plugins": "extensions/plugins",
  "publishing": "extensions/publishing",
};

/**
 * Old heading -> new heading, for a part that moved to another page or got a
 * new name. The server never sees a #fragment, so the old page sends the
 * reader on (components/docs/moved-heading.tsx).
 */
export const MOVED_HEADINGS: Record<string, string> = {};

/** The moved headings of one page: old id -> address on the docs host. */
export function movedHeadingsOf(slug: string): Record<string, string> {
  return Object.fromEntries(
    Object.entries(MOVED_HEADINGS)
      .filter(([from]) => from.startsWith(`${slug}#`))
      .map(([from, to]) => [from.slice(slug.length + 1), to]),
  );
}
