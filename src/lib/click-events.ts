// What the site counts besides page views: a few clicks, sent to the same
// Umami as the page views (src/app/layout.tsx). The names and values here are
// everything that is sent; docs/legal/privacy.md lists them for visitors, so
// change both together.
//
// Umami's script applies Do Not Track itself, in window.umami.track too. With
// Do Not Track on, or the script blocked, nothing leaves the browser.

import { DOCS_HOST } from "./site.ts";

export type ClickEvent = { name: string; data?: Record<string, string> };

declare global {
  interface Window {
    umami?: { track: (name: string, data?: Record<string, string>) => unknown };
  }
}

/** Sends one event. Counting never gets in the way of the click it counts. */
export function track(event: ClickEvent | null) {
  if (!event) return;
  try {
    window.umami?.track(event.name, event.data);
  } catch {
    // Not counted, nothing else.
  }
}

/** Pages a visitor goes to in order to install. */
const INSTALL_PAGES = new Set([
  "/#install",
  "/download",
  "/docs/getting-started/installation",
  "/docs/getting-started/lite",
  "/docs/imap-proxy",
]);

const inDocs = (url: URL) => url.hostname === DOCS_HOST || /^\/docs(\/|$)/.test(url.pathname);
/** A docs page counts as /docs/..., whichever host it is on, so the numbers go on from before the docs had their own. */
const pagePath = (url: URL) =>
  url.hostname === DOCS_HOST && !/^\/docs(\/|$)/.test(url.pathname) ? `/docs${url.pathname}`.replace(/\/$/, "") : url.pathname;

/**
 * The event for a link, or null for a link that isn't counted. `href` is the
 * link's full address, `from` that of the page it is on. The install event
 * leaves out links inside the docs, where those pages are ordinary neighbours.
 */
export function linkEvent(href: string, from: string): ClickEvent | null {
  let url: URL;
  let page: URL;
  try {
    url = new URL(href);
    page = new URL(from);
  } catch {
    return null;
  }
  if (url.host === page.host || inDocs(url)) {
    const path = pagePath(url) + (url.hash === "#install" ? url.hash : "");
    if (!INSTALL_PAGES.has(path) || inDocs(page)) return null;
    return { name: "open-install", data: { to: path } };
  }
  switch (url.hostname) {
    case "demo.bulwarkmail.org":
      return { name: "open-demo" };
    case "extensions.bulwarkmail.org":
      return { name: "open-extensions" };
    case "github.com": {
      // "webmail", "webmail/releases": the project and the part of it. An
      // issue number or a file name stays out.
      const [owner, repo, part] = url.pathname.split("/").filter(Boolean);
      if (owner !== "bulwarkmail") return null;
      return { name: "open-github", data: { to: [repo ?? "organisation", part].filter(Boolean).join("/") } };
    }
    default:
      return null;
  }
}

const COMMANDS: [string, RegExp][] = [
  ["installer", /bulwarkmail\.org\/install\.sh/],
  ["proxmox", /bulwarkmail\.org\/proxmox\.sh/],
  ["setup-script", /bulwarkmail\.org\/install\b/],
  ["mcp", /bulwarkmail\.org\/mcp\b/],
  ["legacy-proxy", /bulwarkmail\/legacy-proxy|legacy-proxy\/releases/],
  ["docker", /docker (run|pull)[\s\S]*ghcr\.io\/bulwarkmail\/webmail(-lite)?\b/],
  ["compose", /image:\s*ghcr\.io\/bulwarkmail\/webmail\b|bulwarkmail\.org\/compose\.yml/],
  ["helm", /helmforge\/bulwark-mail/],
  ["source", /git clone[\s\S]*bulwarkmail\/webmail\b/],
];

/**
 * The event for a copied code block: which install command it holds, never
 * the text. Null for a block that installs nothing.
 */
export function copyEvent(text: string): ClickEvent | null {
  const command = COMMANDS.find(([, pattern]) => pattern.test(text))?.[0];
  return command ? { name: "copy-install", data: { command } } : null;
}

/**
 * Runs in the browser before each page view and event is sent (Umami's
 * data-before-send, set in the layout). It keeps the path and the utm_ tags of
 * an address and drops the rest of its query: the link that confirms a support
 * sign-up carries its secret there. A page on the docs host is sent as
 * /docs/..., like linkEvent does. A string, because the layout puts it in front
 * of Umami's script as an inline script.
 */
export const CLEAN_VISIT = `window.bwCleanVisit=function(t,p){function c(a){if(!a)return a;try{var r=a.charAt(0)==='/',u=new URL(a,location.origin),k=new URLSearchParams();u.searchParams.forEach(function(v,n){if(/^utm_(source|medium|campaign|content|term)$/.test(n))k.set(n,v)});var q=k.toString();return(r?'':u.origin)+u.pathname+(q?'?'+q:'')+u.hash}catch(e){return'/'}}p.url=c(p.url);if(location.hostname===${JSON.stringify(DOCS_HOST)}&&p.url)p.url=p.url.replace(/^(https?:\\/\\/[^\\/]+)?\\/(?!docs(?:[\\/?#]|$))/,'$1/docs/').replace(/\\/docs\\/(?=[?#]|$)/,'/docs');p.referrer=c(p.referrer);return p};`;
