import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import * as z from "zod/v4";
import { docPageMarkdown, llmsTxt, markdownUrl, sectionMarkdown } from "./agent-docs";
import { getAllDocs, getDocSections, searchDocs } from "./docs";
import { fetchReleases, formatReleaseDate, type Release } from "./releases";
import { GITHUB_REPO, INSTALL_COMMAND, SITE_URL, siteUrl } from "./site";
import { BULWARK_FOR_OLDER_STALWART, STALWART_MIN, STALWART_UPGRADE_PATH } from "./version";

// The MCP server at /mcp: the docs for AI tools that would rather search than
// read llms-full.txt. It reads the same files as llms.txt and the .md pages.
//
// It is public, so it can't do anything a visitor couldn't: no sign-in, no
// writes, and no request to an address a caller names. The one lookup it makes
// is the release list from GitHub, always the same one and at most every ten
// minutes. A new server is made for each request and nothing is kept between
// two requests.

/** The largest request it reads. The longest honest one is a few hundred bytes. */
const MAX_REQUEST_BYTES = 32 * 1024;
/** The longest piece of a page one answer holds. Longer pages come in parts. */
const PART_LENGTH = 24_000;
const RELEASE_LOOKUP_MS = 10 * 60 * 1000;

const INSTRUCTIONS = `The documentation of Bulwark, an open-source webmail (mail, calendar, contacts, files) for Stalwart Mail Server. It also works with other IMAP servers through Bulwark's Legacy Proxy; for those, start with the page imap-proxy. Use search_docs to find a page, then read_page to read it. Before you name a version or a requirement, call get_version. Quote the page's address so the person can check it.`;

const answer = (text: string) => ({ content: [{ type: "text" as const, text }] });
const failure = (text: string) => ({ ...answer(text), isError: true });

/**
 * The docs page or section a caller means: a slug, a path or a full address,
 * with or without .md. Only names the docs list themselves count, so nothing a
 * caller writes ever becomes a file path.
 */
export function resolvePage(page: string): string | null {
  const slug = page
    .trim()
    .replace(/^https?:\/\/((www|beta|docs|docs\.beta)\.)?bulwarkmail\.org/i, "")
    .replace(/[?#].*$/, "")
    .replace(/^\/+/, "")
    .replace(/^docs(\/|$)/, "")
    .replace(/\.md$/, "")
    .replace(/\/+$/, "");
  const known = getDocSections().some((s) => s.slug === slug) || getAllDocs().some((d) => d.slug === slug);
  return known ? slug : null;
}

/** Part `part` of a text, cut at line ends, and how many parts there are. */
export function partOf(text: string, part: number): { text: string; parts: number } {
  const pieces: string[] = [];
  let rest = text;
  while (rest.length > PART_LENGTH) {
    const line = rest.lastIndexOf("\n", PART_LENGTH);
    const end = line > PART_LENGTH / 2 ? line + 1 : PART_LENGTH;
    pieces.push(rest.slice(0, end));
    rest = rest.slice(end);
  }
  pieces.push(rest);
  return { text: pieces[part - 1] ?? "", parts: pieces.length };
}

let releases: { at: number; latest: Promise<Release | undefined> } | null = null;

/** The newest stable release. A failed lookup counts too, so callers can't make the site ask GitHub again and again. */
function latestRelease(): Promise<Release | undefined> {
  const now = Date.now();
  if (!releases || now - releases.at > RELEASE_LOOKUP_MS) {
    releases = { at: now, latest: fetchReleases().then((list) => list[0]) };
  }
  return releases.latest;
}

function buildServer(): McpServer {
  const server = new McpServer(
    { name: "bulwark-docs", title: "Bulwark docs", version: "1.0.0", websiteUrl: SITE_URL },
    { instructions: INSTRUCTIONS },
  );
  const annotations = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

  // Older clients may send a list of calls in one request. The rate limit
  // counts requests, so a request gets one tool call.
  let calls = 0;
  const once = <T>(run: () => T) =>
    ++calls > 1 ? failure("One tool call per request. Send the next one in a request of its own.") : run();

  server.registerTool(
    "search_docs",
    {
      title: "Search the Bulwark docs",
      description:
        "Use this to find the docs pages about a topic: installing, settings, features, errors, updates, plugins. Returns titles, addresses and a short excerpt, best match first. Two to five words work better than a full sentence.",
      inputSchema: z.object({
        query: z.string().min(2).max(200).describe("What to look for, for example: reverse proxy caddy"),
        limit: z.number().int().min(1).max(15).default(8).describe("How many results at most"),
      }),
      annotations,
    },
    ({ query, limit }) =>
      once(() => {
        const results = searchDocs(query).slice(0, limit);
        if (results.length === 0) return answer("No page matches. Try fewer or other words, or list_pages.");
        return answer(
          results
            .map((r) => {
              const url = `${markdownUrl(r.slug)}${r.heading ? `#${r.heading.id}` : ""}`;
              const title = r.heading ? `${r.title}: ${r.heading.text}` : r.title;
              return `- [${title}](${url})\n  ${r.excerpt.replace(/\s+/g, " ")}`;
            })
            .join("\n"),
        );
      }),
  );

  server.registerTool(
    "read_page",
    {
      title: "Read a Bulwark docs page",
      description:
        "Use this to read one docs page as markdown. Takes an address or path from search_docs or list_pages, such as deployment/docker. Long pages come in parts; the answer says how many.",
      inputSchema: z.object({
        page: z.string().min(1).max(300).describe("The page, for example: getting-started/installation"),
        part: z.number().int().min(1).max(100).default(1).describe("Which part of a long page"),
      }),
      annotations,
    },
    ({ page, part }) =>
      once(() => {
        const slug = resolvePage(page);
        if (!slug) return failure("There is no docs page at that address. Use search_docs or list_pages to find it.");
        const section = getDocSections().find((s) => s.slug === slug);
        const body = section ? sectionMarkdown(section) : (docPageMarkdown(slug) ?? "");
        const piece = partOf(body, part);
        if (part > piece.parts) {
          return failure(`This page has ${piece.parts === 1 ? "one part" : `${piece.parts} parts`}.`);
        }
        if (piece.parts === 1) return answer(piece.text);
        const next = part < piece.parts ? ` Ask for part ${part + 1} to read on.` : "";
        return answer(`${piece.text}\n\n[Part ${part} of ${piece.parts} of ${markdownUrl(slug)}.${next}]`);
      }),
  );

  server.registerTool(
    "list_pages",
    {
      title: "List the Bulwark docs pages",
      description:
        "Use this for an overview. With a section it lists every page of it. Without one it is the site's llms.txt: the most important facts, then the main pages of all sections.",
      inputSchema: z.object({
        section: z
          .string()
          .max(60)
          .optional()
          .describe(`One of: ${getDocSections().map((s) => s.slug).join(", ")}`),
      }),
      annotations,
    },
    ({ section }) =>
      once(() => {
        if (!section) return answer(llmsTxt());
        const found = getDocSections().find((s) => s.slug === section.trim().toLowerCase());
        return found
          ? answer(sectionMarkdown(found))
          : failure(`No such section. The sections are ${getDocSections().map((s) => s.slug).join(", ")}.`);
      }),
  );

  server.registerTool(
    "get_version",
    {
      title: "Current version and requirements",
      description:
        "Use this for the current Bulwark release, the mail server version it needs, and what the machine needs.",
      inputSchema: z.object({}),
      annotations,
    },
    () =>
      once(async () => {
        const latest = await latestRelease();
        return answer(
          [
            latest
              ? `Current release: Bulwark ${latest.version}, published ${formatReleaseDate(latest.date)}. Notes: ${latest.url}`
              : `The current release could not be looked up just now. It is on ${GITHUB_REPO}/releases/latest.`,
            `Mail server: Stalwart ${STALWART_MIN} or newer. For an older Stalwart, Bulwark ${BULWARK_FOR_OLDER_STALWART} until the server is updated: ${siteUrl(STALWART_UPGRADE_PATH)}.md`,
            `Other mail servers with IMAP and SMTP (Dovecot, mailcow, a hosting provider): through the Legacy Proxy, which one Compose file starts together with Bulwark. Needs Docker with Compose 2.24. Steps: ${markdownUrl("imap-proxy")}`,
            `Installer (run as root, ${INSTALL_COMMAND}): Debian 12 or 13, Ubuntu 22.04 or 24.04, amd64 or arm64, 1 GB of memory, 4 GB of free disk. Details: ${markdownUrl("deployment/installer")}`,
            `Docker image: ghcr.io/bulwarkmail/webmail, amd64 and arm64. Details: ${markdownUrl("deployment/requirements")}`,
          ].join("\n"),
        );
      }),
  );

  return server;
}

// Nothing here goes to the log: an error can quote what the caller sent.
const silent = () => {};

export const mcpHandler = createMcpHandler(buildServer, {
  responseMode: "json",
  maxRequestBodySize: MAX_REQUEST_BYTES,
  // The docs only change with a deploy, so there is nothing to subscribe to.
  maxSubscriptions: 0,
  onerror: silent,
  logger: { warn: silent },
});
