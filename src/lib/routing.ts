import { DOCS_HOST, DOCS_URL, SITE_URL } from "./site.ts";
import { MOVED_PAGES } from "./docs-moves.ts";

// Which host answers what. The docs are pages under /docs in the app and live
// at DOCS_URL, without the /docs; everything else is on SITE_URL. All rules
// are in this one function, so that every old address reaches the page in one
// redirect. src/proxy.ts applies it to each request.

/** What the docs host serves. next.config.ts has the rewrite for each. */
export type Serve =
  /** The HTML page. */
  | "page"
  /** The page as markdown, because the request asked for it. */
  | "markdown"
  /** The page as markdown, by its .md address. */
  | "markdown-file"
  /** The docs host's own robots.txt and sitemap.xml. */
  | "file";

/** null: the app serves the address as it is. */
export type Route = { redirect: string } | { serve: Serve } | null;

/** The pages, files and services of the main site, by the first part of their path. */
export const MAIN_SITE = [
  "about",
  "api",
  "brand",
  "changelog",
  "changelog.md",
  "choose",
  "compose.yml",
  "download",
  "homelab",
  "hosting-providers",
  "install",
  "mcp",
  "organisations",
  "press",
  "small-business",
  "support",
];

/** What both hosts serve: the app's own files, and what the pages load. */
const SHARED =
  /^\/(_next\/|_img\/|api\/docs-search$|\.well-known\/|screenshots\/|diagrams\/|branding\/|logos\/|beauty\/|press\/.*\.|favicon\.ico$|manifest\.webmanifest$|llms\.txt$|llms-full\.txt$|admin-v1\.openapi\.json$|[\w-]+\.(png|gif|svg|sh)$)/;

/** The highest q the Accept header gives any of the ranges, 0 if it names none. */
function quality(accept: string, ranges: string[]): number {
  let best = 0;
  for (const part of accept.split(",")) {
    const [range, ...params] = part.toLowerCase().split(";").map((p) => p.trim());
    if (!ranges.includes(range)) continue;
    const q = params.find((p) => p.startsWith("q="));
    best = Math.max(best, q ? Number(q.slice(2)) || 0 : 1);
  }
  return best;
}

/**
 * True when the Accept header names text/markdown itself, at least as high as
 * HTML, which is what agents such as Claude Code send. Wildcards count for HTML
 * only, so a browser and a plain curl keep getting the HTML page.
 */
export function prefersMarkdown(accept: string | null): boolean {
  if (!accept) return false;
  const markdown = quality(accept, ["text/markdown"]);
  return markdown > 0 && markdown >= quality(accept, ["text/html", "text/*", "*/*"]);
}

const withoutSlash = (path: string) => path.replace(/(?<=.)\/+$/, "");

/** Where a docs page is today. `page` is its path without /docs, with or without .md. */
function docsAddress(page: string, query: string): string {
  if (page === "" || page === "/") return `${DOCS_URL}/${query}`;
  const suffix = page.endsWith(".md") ? ".md" : "";
  const slug = page.slice(1, page.length - suffix.length);
  const moved = Object.hasOwn(MOVED_PAGES, slug) ? MOVED_PAGES[slug] : slug;
  if (moved.startsWith("/")) return `${SITE_URL}${moved}${query}`;
  const [target, hash] = moved.split("#");
  return `${DOCS_URL}/${target}${suffix}${query}${hash ? `#${hash}` : ""}`;
}

/** What to do with a request. `query` is empty or starts with "?". */
export function route({ host, path, query = "", accept = null }: { host: string; path: string; query?: string; accept?: string | null }): Route {
  const onDocs = host.replace(/:\d+$/, "").toLowerCase() === DOCS_HOST;
  const clean = withoutSlash(path);

  // The old addresses, on either host.
  if (clean === "/docs.md") return { redirect: `${DOCS_URL}/llms.txt${query}` };
  if (clean === "/docs" || clean.startsWith("/docs/")) return { redirect: docsAddress(clean.slice("/docs".length), query) };

  if (!onDocs) {
    // The site used to have a Lite mode behind /?edition=lite. Every other page
    // with ?edition= renders as it is.
    if (clean === "/" && new URLSearchParams(query).get("edition") === "lite") {
      return { redirect: `${DOCS_URL}/getting-started/lite` };
    }
    return clean === path ? null : { redirect: `${SITE_URL}${clean}${query}` };
  }

  if (clean === "/robots.txt" || clean === "/sitemap.xml") return { serve: "file" };
  if (SHARED.test(clean)) return null;
  if (MAIN_SITE.includes(clean.split("/")[1])) return { redirect: `${SITE_URL}${clean}${query}` };
  const address = docsAddress(clean, query);
  if (clean !== path || address !== `${DOCS_URL}${clean}${query}`) return { redirect: address };
  if (clean.endsWith(".md")) return { serve: "markdown-file" };
  return { serve: prefersMarkdown(accept) ? "markdown" : "page" };
}
