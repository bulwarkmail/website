// Facts about the site that several pages, the structured data and the files
// for AI tools (llms.txt, robots.txt) all state. Keep them in one place.

export const SITE_URL = "https://bulwarkmail.org";
/** Where the docs live. Every full address of a docs page is built from this, through siteUrl. */
export const DOCS_URL = `${SITE_URL}/docs`;

/** The full address of a path on this site. A docs path, such as /docs/guides/x, goes to DOCS_URL. */
export function siteUrl(path: string): string {
  const docs = path.match(/^\/docs(?=[/?#]|$)(.*)$/);
  return docs ? `${DOCS_URL}${docs[1]}` : `${SITE_URL}${path}`;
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
