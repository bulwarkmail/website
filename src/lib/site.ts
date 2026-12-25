// Facts about the site that several pages, the structured data and the files
// for AI tools (llms.txt, robots.txt) all state. Keep them in one place.

// The site answers on two hosts: SITE_URL for everything but the docs, and
// DOCS_URL for the docs. Both are set when the site is built, because the pages
// are built with their links in them (beta.yml and production.yml). `npm run
// dev` uses localhost and docs.localhost, which browsers resolve without DNS.
const DEV = process.env.NODE_ENV === "development";
const origin = (url: string) => url.trim().replace(/\/+$/, "");

export const SITE_URL = origin(process.env.NEXT_PUBLIC_SITE_URL || (DEV ? "http://localhost:3001" : "https://bulwarkmail.org"));
export const DOCS_URL = origin(
  process.env.NEXT_PUBLIC_DOCS_URL || (DEV ? "http://docs.localhost:3001" : "https://docs.bulwarkmail.org"),
);
export const DOCS_HOST = new URL(DOCS_URL).hostname;

/** The part of a path after /docs ("" for the start page), or null for a path that isn't in the docs. */
function docsPart(path: string): string | null {
  return path.match(/^\/docs(?=[/?#]|$)(.*)$/)?.[1] ?? null;
}

/**
 * The full address of a path on this site. The source and the docs write a docs
 * page as /docs/guides/x, whatever host it is on; this turns it into its address.
 */
export function siteUrl(path: string): string {
  const docs = docsPart(path);
  return docs === null ? `${SITE_URL}${path}` : `${DOCS_URL}${docs}`;
}

/** A docs path as it is on the docs host itself: /docs/guides/x is /guides/x there, and /docs is /. */
export function docsHostPath(path: string): string {
  const docs = docsPart(path) ?? path;
  return docs.startsWith("/") ? docs : `/${docs}`;
}

export const GITHUB_ORG = "https://github.com/bulwarkmail";
export const GITHUB_REPO = "https://github.com/bulwarkmail/webmail";
export const DEMO_URL = "https://demo.bulwarkmail.org";
export const EXTENSIONS_URL = "https://extensions.bulwarkmail.org/";
export const DISCORD_URL = "https://discord.com/invite/tYCujymGrT";
export const CONTACT_EMAIL = "dev@bulwarkmail.org";
/** The one-line installer (deploy/install.sh in the webmail repo, served through next.config.ts). */
export const INSTALL_COMMAND = "curl -fsSL https://bulwarkmail.org/install.sh | sh";
/** Creates a VM from the image on a Proxmox VE node (deploy/proxmox.sh, served through next.config.ts). */
export const PROXMOX_COMMAND = 'bash -c "$(curl -fsSL https://bulwarkmail.org/proxmox.sh)"';
/** Bulwark and the Legacy Proxy for an IMAP server, as in docs/imap-proxy.md; Compose reads DOMAIN from .env. */
export const IMAP_COMMANDS = `mkdir bulwark && cd bulwark
curl -fsSL -o compose.yml https://raw.githubusercontent.com/bulwarkmail/legacy-proxy/main/compose.bulwark.yml
echo "DOMAIN=webmail.example.com" > .env
docker compose up -d`;
/** The release with the VM images; their file names carry the version, so no file can be linked as latest. */
export const LATEST_RELEASE = "https://github.com/bulwarkmail/webmail/releases/latest";
/** The public iPhone beta. The same link is in docs/features/mobile.md. */
export const TESTFLIGHT_URL = "https://testflight.apple.com/join/rumcjNSp";
export const ANDROID_RELEASES = "https://github.com/bulwarkmail/native/releases";

/** The pages written for one kind of reader. Their metadata and llms.txt both read this. */
export const AUDIENCE_PAGES = {
  hostingProviders: {
    path: "/hosting-providers",
    title: "Bulwark for hosters and email providers",
    description:
      "One Bulwark webmail for every customer of a hoster or email provider that runs Stalwart: your branding or the customer's per web address, the server picked by mail domain, a way into a mailbox from your panel, a policy per domain or plan, and several replicas. Free under AGPL-3.0, with no fee per mailbox.",
  },
  organisations: {
    path: "/organisations",
    title: "Bulwark for organisations",
    description:
      "Webmail for IT departments, schools and the public sector that run Stalwart: single sign-on, policies per domain and group, organisation signatures, and a switch that stops third-party traffic.",
  },
  smallBusiness: {
    path: "/small-business",
    title: "Bulwark for small businesses",
    description:
      "Shared mailboxes, shared calendars, signatures and out-of-office replies for a small team on Stalwart, installed as one container. Free under AGPL-3.0.",
  },
  homelab: {
    path: "/homelab",
    title: "Bulwark at home",
    description:
      "Webmail for the Stalwart server in your home lab: one container for amd64 or arm64, Compose next to Stalwart, or Bulwark Lite as static files with no Node process.",
  },
} as const;
