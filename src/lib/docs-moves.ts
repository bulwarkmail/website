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
  "features/telemetry": "legal/privacy/telemetry",
  "guides/organisation/team-inbox": "guides/organisation/team-mailboxes",
};

/**
 * Old heading -> new heading, for a part that moved to another page or got a
 * new name. For a page in MOVED_PAGES the old heading is looked up on the new
 * page, because the browser takes the #fragment along. The server never sees a #fragment, so the old page sends the
 * reader on (components/docs/moved-heading.tsx).
 */
export const MOVED_HEADINGS: Record<string, string> = {
  "features/email#filters": "features/email/filters#filters",
  "features/email#server-rules-from-your-mail-host": "features/email/filters#server-rules-from-your-mail-host",
  "features/email#vacation-responder": "features/email/filters#vacation-responder",
  "features/calendar#sharing-and-invitations": "features/calendar/sharing#sharing-and-invitations",
  "features/calendar#invitations-you-havent-answered": "features/calendar/sharing#invitations-you-havent-answered",
  "features/calendar#forwarding-an-invitation": "features/calendar/sharing#forwarding-an-invitation",
  "features/calendar#find-a-time": "features/calendar/sharing#find-a-time",
  "features/calendar#share-your-freebusy": "features/calendar/sharing#share-your-freebusy",
  "features/calendar#answer-for-someone-else": "features/calendar/sharing#answer-for-someone-else",
  "features/calendar#shared-calendar-grouping": "features/calendar/sharing#shared-calendar-grouping",
  "features/calendar#company-calendars": "features/calendar/sharing#company-calendars",
  "features/calendar#booking-pages": "features/calendar/booking-pages#booking-pages",
  "features/calendar#request-and-approval": "features/calendar/booking-pages#request-and-approval",
  "features/calendar#availability-and-storage": "features/calendar/booking-pages#availability-and-storage",
  "features/calendar#meeting-polls": "features/calendar/booking-pages#meeting-polls",
  "features/ai-assistant#for-administrators": "features/ai-assistant/admin#settings",
  "features/ai-assistant#webmail-versions": "features/ai-assistant/admin#webmail-versions",
  "guides/admin#signing-in": "guides/admin/signing-in#signing-in",
  "guides/admin#signing-in-with-sso": "guides/admin/signing-in#signing-in-with-sso",
  "guides/admin#admin-groups": "guides/admin/signing-in#admin-groups",
  "guides/admin#turning-the-admin-password-off": "guides/admin/signing-in#turning-the-admin-password-off",
  "guides/admin#delegate-audit-and-session-access": "guides/admin/signing-in#delegate-audit-and-session-access",
  "guides/admin#administration-api": "guides/admin/signing-in#administration-api",
  "guides/admin#sign-out-other-administrators": "guides/admin/signing-in#sign-out-other-administrators",
  "guides/plugins#hooks": "extensions/plugins/hooks#hooks",
  "guides/plugins#apis": "extensions/plugins/api#apis",
  "guides/plugins#text-checkers": "extensions/plugins/api#text-checkers",
  "guides/plugins#mail-queries-and-the-list-on-screen": "extensions/plugins/api#mail-queries-and-the-list-on-screen",
  "guides/plugins#keywords-and-labels": "extensions/plugins/api#keywords-and-labels",
  "guides/plugins#surfaces": "extensions/plugins/places#surfaces",
  "guides/plugins#network-access": "extensions/plugins/network#network-access",
  "guides/plugins#revoking-when-an-administrator-removes-the-plugin": "extensions/plugins/network#revoking-when-an-administrator-removes-the-plugin",
  "guides/plugins#app-passwords-for-the-mail-account": "extensions/plugins/network#app-passwords-for-the-mail-account",
  "guides/plugins#server-sent-events": "extensions/plugins/network#server-sent-events",
  "guides/plugins#frameorigins-and-csp": "extensions/plugins/network#frameorigins-and-csp",
  "guides/plugins#development-workflow": "extensions/plugins#development-workflow",
  "guides/plugins#how-a-plugin-runs": "extensions/plugins#how-a-plugin-runs",
  "guides/plugins#the-apps-controls": "extensions/plugins#the-apps-controls",
  "legal/privacy/telemetry#what-we-collect": "legal/privacy/telemetry#what-is-sent",
  "legal/privacy/telemetry#error-counts": "legal/privacy/telemetry#error-counts-schema-2",
  "legal/privacy/telemetry#sending-error-counts-right-away": "legal/privacy/telemetry#instant-error-counts",
  "legal/privacy/telemetry#what-we-never-collect": "legal/privacy/telemetry#what-is-never-sent",
  "legal/privacy/telemetry#default-state-and-inspection": "legal/privacy/telemetry#in-the-admin-console",
  "legal/privacy/telemetry#how-to-turn-it-on": "legal/privacy/telemetry#default-state",
  "legal/privacy/telemetry#how-to-turn-it-off-again": "legal/privacy/telemetry#how-to-opt-out-again",
  "deployment/updating#plugin-signatures-123": "deployment/updating/release-notes#plugin-signatures-123",
  "deployment/updating#translation-124": "deployment/updating/release-notes#translation-124",
  "deployment/updating#plugins-124": "deployment/updating/release-notes#plugins-124",
  "deployment/updating#update-to-125": "deployment/updating/release-notes#update-to-125",
  "development/contributing#project-structure": "development/architecture#project-structure",
};

/** The moved headings of one page: old id -> address on the docs host. */
export function movedHeadingsOf(slug: string): Record<string, string> {
  return Object.fromEntries(
    Object.entries(MOVED_HEADINGS)
      .filter(([from]) => from.startsWith(`${slug}#`))
      .map(([from, to]) => [from.slice(slug.length + 1), to]),
  );
}
