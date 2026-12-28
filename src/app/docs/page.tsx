import Link from "@/components/site-link";
import type { Metadata } from "next";
import { SearchButton } from "@/components/docs/docs-search";
import { pageMetadata } from "@/lib/og";

export const metadata: Metadata = pageMetadata({
  title: "Documentation - Bulwark Webmail for Stalwart",
  description:
    "How to install, use and run Bulwark, the open-source webmail for Stalwart Mail Server, for an organisation or for customers, and how to write plugins for it.",
  path: "/docs",
  markdown: "/docs/llms.txt",
});

/** What people come here for, with the pages for it. Titles say what a page helps with. */
const ROWS: { title: string; links: [href: string, label: string][] }[] = [
  {
    title: "Install Bulwark",
    links: [
      ["/docs/getting-started/installation", "Pick a way to install"],
      ["/docs/deployment/installer", "One command on Debian or Ubuntu"],
      ["/docs/deployment/docker", "Docker, next to a Stalwart you have"],
      ["/docs/deployment/docker/compose", "Docker Compose, Stalwart included"],
      ["/docs/imap-proxy", "With an IMAP server, such as Dovecot"],
      ["/docs/getting-started/lite", "Bulwark Lite, as static files"],
      ["/docs/getting-started/stalwart-setup", "Settings Stalwart needs"],
      ["/docs/deployment/home-server", "At home or on a NAS"],
      ["/docs/deployment/updating", "Update"],
    ],
  },
  {
    title: "Use the webmail",
    links: [
      ["/docs/features/email", "Email"],
      ["/docs/features/calendar", "Calendar"],
      ["/docs/features/contacts", "Contacts"],
      ["/docs/features/files", "Files"],
      ["/docs/features/mobile", "Phone app and notifications"],
      ["/docs/guides/multi-account", "Several accounts"],
      ["/docs/guides/account-security", "Password and two-factor"],
      ["/docs/features/accessibility", "Accessibility"],
    ],
  },
  {
    title: "Run it for an organisation",
    links: [
      ["/docs/guides/organisation/rollout", "Plan a rollout"],
      ["/docs/guides/admin", "Admin console"],
      ["/docs/getting-started/configuration/authentication", "Single sign-on"],
      ["/docs/guides/organisation/domains-and-groups", "Rules per domain or group"],
      ["/docs/guides/organisation/signatures", "Company signatures"],
      ["/docs/guides/migration", "Move from another webmail"],
      ["/docs/guides/licensing", "Licences and support"],
    ],
  },
  {
    title: "Host it for customers",
    links: [
      ["/docs/deployment/hosting-providers", "Branding and servers per customer"],
      ["/docs/deployment/multi-instance", "Several instances"],
      ["/docs/deployment/kubernetes", "Kubernetes"],
      ["/docs/guides/embedded-sso", "Inside your customer portal"],
      ["/docs/guides/impersonation", "Open a customer's mailbox"],
      ["/docs/deployment/monitoring", "Monitoring"],
    ],
  },
  {
    title: "Write a plugin or theme",
    links: [
      ["/docs/extensions/plugins", "Write a plugin"],
      ["/docs/guides/customization", "Make a theme"],
      ["/docs/extensions/manifest", "manifest.json"],
      ["/docs/extensions/publishing", "Publish it"],
      ["/docs/development/contributing", "Work on Bulwark itself"],
    ],
  },
  {
    title: "Use AI tools",
    links: [
      ["/docs/getting-started/ai-agents", "Let an agent install Bulwark"],
      ["/docs/guides/ai-tools", "These docs in an assistant"],
      ["/docs/features/ai-assistant", "The AI assistant in the webmail"],
    ],
  },
  {
    title: "Fix a problem",
    links: [
      ["/docs/guides/troubleshooting", "Troubleshooting"],
      ["/docs/getting-started/facts", "Questions and answers"],
      ["https://github.com/bulwarkmail/webmail/issues", "Report a bug"],
    ],
  },
];

export default function DocsPage() {
  return (
    <div className="bw-docs-wide">
      <div className="prose-docs">
        <h1>Documentation</h1>
      </div>
      <SearchButton large />
      <div className="bw-manual">
        {ROWS.map((row) => (
          <section key={row.title}>
            <h2>{row.title}</h2>
            <ul>
              {row.links.map(([href, label]) => (
                <li key={href}>
                  <Link docs href={href} className="bw-link">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
