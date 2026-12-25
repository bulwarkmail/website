// The docs pages in the order readers see them: the page list, the group pages,
// previous and next, the sitemap and llms.txt all follow this file. A page's
// place here has nothing to do with its address, which is its path under docs/
// and stays as it is when the page moves in the list.
//
// Every page under docs/ is in here once; src/lib/docs-links.test.mjs checks it.

export type NavPage = string | { page: string; children: string[] };

export interface NavGroup {
  /** The address of the group's own page, /docs/<slug>. */
  slug: string;
  label: string;
  /** One paragraph for the group's own page. */
  intro: string;
  pages: NavPage[];
}

const under = (page: string, children: string[]): NavPage => ({ page, children: children.map((c) => `${page}/${c}`) });

export const DOCS_NAV: NavGroup[] = [
  {
    slug: "getting-started",
    label: "Start",
    intro: "What Bulwark is, what it needs from Stalwart, and the shortest way to a first inbox.",
    pages: [
      "getting-started/introduction",
      "getting-started/editions",
      "getting-started/stalwart-setup",
      "getting-started/installation",
      "getting-started/lite",
      "getting-started/demo-mode",
      "getting-started/facts",
      "getting-started/comparison",
      "getting-started/ai-agents",
    ],
  },
  {
    slug: "deployment",
    label: "Install and run",
    intro: "Every way to run Bulwark on your own server, and how to update, watch and secure it.",
    pages: [
      "deployment/requirements",
      under("deployment/installer", ["command", "backups", "from-compose", "vm-image", "proxmox", "security"]),
      "deployment/updates",
      under("deployment/docker", ["compose", "reverse-proxy"]),
      "deployment/home-server",
      "deployment/static",
      "deployment/stalwart-app",
      "deployment/manual",
      under("imap-proxy", ["configuration", "gmail", "reference", "security", "upgrading", "admin-api", "development"]),
      "deployment/kubernetes",
      "deployment/multi-instance",
      "deployment/hosting-providers",
      under("deployment/updating", ["release-notes", "stalwart-1-0"]),
      "deployment/security-updates",
      "deployment/monitoring",
      "deployment/post-quantum-tls",
    ],
  },
  {
    slug: "features",
    label: "Use Bulwark",
    intro: "What you can do in Bulwark, in the browser and on the phone.",
    pages: [
      "features/overview",
      under("features/email", [
        "composing",
        "search",
        "filters",
        "booking-cards",
        "import-export",
        "offline",
        "organisation-checks",
      ]),
      under("features/calendar", ["sharing", "booking-pages"]),
      "features/contacts",
      "features/files",
      "features/mobile",
      "features/pwa",
      "features/tabs",
      "features/team-mailboxes",
      "features/ai-assistant",
      "features/add-ons",
      "features/accessibility",
      "guides/multi-account",
      "guides/account-security",
      "guides/smime",
      "guides/keyboard-shortcuts",
    ],
  },
  {
    slug: "guides",
    label: "Administer",
    intro: "For the people who run Bulwark for others: settings, sign-in, rules for an organisation, plugins and problems.",
    pages: [
      "guides/troubleshooting",
      { page: "guides/admin", children: ["guides/admin/signing-in"] },
      under("getting-started/configuration", ["authentication", "environment-reference"]),
      under("guides/organisation", [
        "rollout",
        "domains-and-groups",
        "signatures",
        "templates",
        "external-mail",
        "sessions",
        "third-party-traffic",
        "shared-tags",
        "delegates",
        "team-mailboxes",
        "recover-deleted-items",
        "phishing-reports",
        "classification-labels",
        "link-check",
        "send-checks",
        "company-calendars",
        "find-a-time",
        "out-of-office",
        "announcements",
        "device-policies",
        "offline-mode",
        "mail-import-export",
        "proofreading",
      ]),
      "guides/customization",
      "features/accessibility/admin",
      "features/ai-assistant/admin",
      "guides/plugins",
      "guides/marketplace",
      "guides/plugin-signing",
      "guides/licensing",
      "guides/embedded-sso",
      "guides/impersonation",
      under("guides/migration", ["roundcube", "snappymail", "nextcloud-mail"]),
      "guides/ai-tools",
    ],
  },
  {
    slug: "extensions",
    label: "Extend",
    intro: "Write plugins and themes for Bulwark and publish them in the extension directory.",
    pages: [
      "extensions/introduction",
      under("extensions/plugins", [
        "places",
        "surfaces",
        "frames",
        "slots",
        "phones-and-tablets",
        "kit",
        "actions",
        "settings",
        "hooks",
        "api",
        "host-api",
        "network",
        "lifecycle",
        "speed-and-errors",
        "permissions",
        "deprecations",
      ]),
      "extensions/manifest",
      "extensions/guidelines",
      "extensions/publishing",
      "extensions/api",
    ],
  },
  {
    slug: "development",
    label: "Contribute",
    intro: "Work on Bulwark itself: set it up, run the tests and find your way around the code.",
    pages: ["development/contributing", "development/architecture", "development/mobile-handoff"],
  },
  {
    slug: "legal",
    label: "Legal",
    intro:
      "What the project's own services collect, what the anonymous usage telemetry sends, and what accessibility law asks of you if you host Bulwark in Germany or the EU.",
    pages: [under("legal/privacy", ["telemetry"]), "legal/accessibility"],
  },
];

/** Every page with its group and, for a page below another, that page. In reading order. */
export function navEntries(): { page: string; group: string; parent?: string }[] {
  return DOCS_NAV.flatMap((group) =>
    group.pages.flatMap((entry) =>
      typeof entry === "string"
        ? [{ page: entry, group: group.slug }]
        : [
            { page: entry.page, group: group.slug },
            ...entry.children.map((page) => ({ page, group: group.slug, parent: entry.page })),
          ],
    ),
  );
}
