import manifest from "@/generated/screenshots.json";
import { getAllDocs, getDocSections, getDocSource, type DocMeta, type DocSection } from "./docs";
import { BULWARK_FOR_OLDER_STALWART, STALWART_MIN, STALWART_UPGRADE_PATH } from "./version";
import { docUpdated } from "./doc-dates";
import { parsePicture } from "./picture-block";
import { PLANS_PAGE } from "./licensing-plans";
import { AUDIENCE_PAGES, DEMO_URL, DISCORD_URL, EXTENSIONS_URL, GITHUB_ORG, GITHUB_REPO, INSTALL_COMMAND, PROXMOX_COMMAND, SITE_URL, DOCS_URL, siteUrl } from "./site";

// The docs as plain markdown for AI tools: llms.txt, llms-full.txt and a .md
// copy of every docs page (lib/routing.ts). Both hosts serve the same llms.txt.
//
// The source files are almost plain markdown already. What a browser needs
// and a language model doesn't is rewritten here:
//   - screenshots come as a light and a dark <img>; the dark one is dropped
//     and the light one becomes a markdown image of the 1280 px WebP
//   - a ```picture block becomes that image and the list of its numbers
//   - notes are one-line <div class="bw-note"> blocks; they become quotes
//   - site links become absolute, and links to docs pages point at the .md
//     copy, so an agent that follows them keeps getting markdown

type Screenshot = { hash: string; widths: number[] };
const screenshots: Record<string, Screenshot> = manifest.images;

export const MARKDOWN_HEADERS = { "Content-Type": "text/markdown; charset=utf-8" };
export const TEXT_HEADERS = { "Content-Type": "text/plain; charset=utf-8" };

/**
 * robots.txt of one host. The Content-Signal line (contentsignals.org) says
 * what the content may be used for once fetched: search results, answers from
 * AI tools, and training. The project wants all three, so people can find out
 * how to run Bulwark wherever they ask.
 */
export function robotsTxt(host: string, disallow: string[]): string {
  return `# A summary of Bulwark for language models: ${host}/llms.txt
# Every docs page is also markdown: add .md to its URL. All in one file: ${DOCS_URL}/llms-full.txt
# To search the docs, connect an MCP client to ${SITE_URL}/mcp

User-agent: *
Content-Signal: search=yes, ai-input=yes, ai-train=yes
Allow: /
${disallow.map((path) => `Disallow: ${path}`).join("\n")}

Sitemap: ${host}/sitemap.xml
`;
}

/** The .md copy of a docs page or section, by slug. */
export const markdownUrl = (slug: string) => siteUrl(`/docs/${slug}.md`);

function absoluteLink(href: string): string {
  if (!href.startsWith("/") || href.startsWith("//")) return href;
  const docs = href.match(/^\/docs\/([^#?]+?)\/?([#?].*)?$/);
  if (docs) return `${markdownUrl(docs[1])}${docs[2] ?? ""}`;
  return siteUrl(href);
}

function screenshotUrl(src: string): string {
  const name = src.match(/^\/screenshots\/([\w-]+)\.webp$/)?.[1];
  const shot = name ? screenshots[name] : undefined;
  if (!name || !shot) return absoluteLink(src);
  const width = shot.widths.includes(1280) ? 1280 : shot.widths[shot.widths.length - 1];
  return `${DOCS_URL}/_img/${name}.${shot.hash}.${width}.webp`;
}

function decodeEntities(text: string): string {
  return text.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
}

/** The inline HTML the notes use, as markdown. */
function inlineHtmlToMarkdown(html: string): string {
  return decodeEntities(
    html
      .replace(/<(b|strong)>(.*?)<\/\1>/g, "**$2**")
      .replace(/<(i|em)>(.*?)<\/\1>/g, "*$2*")
      .replace(/<code>(.*?)<\/code>/g, "`$1`")
      .replace(/<a [^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/g, "[$2]($1)")
      .replace(/<br\s*\/?>/g, " "),
  );
}

function attributes(tag: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of tag.matchAll(/([\w-]+)="([^"]*)"/g)) out[m[1]] = m[2];
  return out;
}

/** Turns a docs file's body into the markdown served to AI tools. */
export function toAgentMarkdown(content: string): string {
  const out: string[] = [];
  let fence: string | null = null;
  let picture: string[] | null = null;

  for (const line of content.replace(/\r\n?/g, "\n").split("\n")) {
    const fenceMark = line.match(/^\s*(`{3,}|~{3,})/)?.[1];
    if (picture) {
      if (!fenceMark) {
        picture.push(line);
        continue;
      }
      const { name, alt, markers } = parsePicture(picture.join("\n"));
      out.push(`![${alt}](${screenshotUrl(`/screenshots/light-${name}.webp`)})`, "");
      out.push(...markers.map((m, i) => rewriteLinks(`${i + 1}. ${m.text}`)));
      picture = null;
      continue;
    }
    if (/^\s*```picture\s*$/.test(line)) {
      picture = [];
      continue;
    }
    if (fence) {
      out.push(line);
      if (fenceMark && fenceMark[0] === fence[0] && fenceMark.length >= fence.length) fence = null;
      continue;
    }
    if (fenceMark) {
      fence = fenceMark;
      // ```tree is the site's file-tree block; to everyone else it is text.
      out.push(line.replace(/^(\s*(?:`{3,}|~{3,}))tree\s*$/, "$1text"));
      continue;
    }

    const img = line.match(/^\s*(<img\s[^>]*>)\s*$/);
    if (img) {
      const a = attributes(img[1]);
      if ((a.class ?? "").includes("theme-dark-only")) continue;
      out.push(`![${a.alt ?? ""}](${screenshotUrl(a.src ?? "")})`);
      continue;
    }

    const note = line.match(/^\s*<div class="[^"]*">(.*)<\/div>\s*$/);
    out.push(note ? `> ${rewriteLinks(inlineHtmlToMarkdown(note[1]))}` : rewriteLinks(line));
  }

  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
}

/** Makes the site links in a line absolute. Code spans are left alone, so an example such as `[x](/path)` stays as written. */
function rewriteLinks(line: string): string {
  return line
    .split(/(`[^`]*`)/)
    .map((part) =>
      part.startsWith("`") ? part : part.replace(/\]\((\/[^)\s]*)\)/g, (_, href) => `](${absoluteLink(href)})`),
    )
    .join("");
}

function editionLabel(doc: Pick<DocMeta, "edition">): string {
  if (doc.edition === "full") return " (Bulwark only, not Lite)";
  if (doc.edition === "lite") return " (Bulwark Lite only)";
  return "";
}

/** One docs page as markdown: its body, with the description and edition note under the title. */
export function docPageMarkdown(slug: string): string | null {
  const source = getDocSource(slug);
  const meta = getAllDocs().find((d) => d.slug === slug);
  if (!source || !meta) return null;

  const updated = docUpdated(slug);
  const intro = [`Source: ${siteUrl(`/docs/${slug}`)}${updated ? `
Last updated: ${updated.slice(0, 10)}` : ""}`];
  if (meta.description) intro.push(`> ${meta.description}`);
  if (meta.edition !== "both" && meta.editionNote) {
    intro.push(`**${meta.edition === "full" ? "Not in Lite." : "Bulwark Lite."}** ${meta.editionNote}`);
  }

  const body = toAgentMarkdown(source.content);
  const h1 = body.match(/^# .*$/m);
  if (!h1 || h1.index === undefined) return `# ${meta.title}\n\n${intro.join("\n\n")}\n\n${body}`;
  const end = h1.index + h1[0].length;
  return `${body.slice(0, end)}\n\n${intro.join("\n\n")}${body.slice(end)}`;
}

function pageList(items: DocMeta[]): string {
  return items
    .map((item) => {
      const indent = item.parent ? "  " : "";
      const note = item.description ? `: ${item.description}` : "";
      return `${indent}- [${item.title}](${markdownUrl(item.slug)})${note}${editionLabel(item)}`;
    })
    .join("\n");
}

/** A docs section as markdown: its intro and its pages. */
export function sectionMarkdown(section: DocSection): string {
  return `# ${section.label}\n\nSource: ${siteUrl(`/docs/${section.slug}`)}\n\n${section.intro}\n\n${pageList(section.items)}\n`;
}

const SUMMARY =
  "Bulwark is an open-source webmail for your own server: mail, calendar, contacts and files in the browser. It is made for Stalwart Mail Server and also works with other IMAP servers, such as Dovecot, through Bulwark's Legacy Proxy.";

/** What an assistant needs before anything else, in the order people ask. Each fact is on the page it links. */
const FIRST_FACTS = [
  `Bulwark is a client, not a mail server. The mail stays on the server the person already has.`,
  `With Stalwart it needs ${STALWART_MIN} or newer. For an older Stalwart, use Bulwark ${BULWARK_FOR_OLDER_STALWART} until the server is updated: ${siteUrl(STALWART_UPGRADE_PATH)}.md`,
  `With any other server that speaks IMAP and SMTP (Dovecot, mailcow, Gmail with an app password), it needs the Legacy Proxy next to it, because Bulwark itself speaks only JMAP. One Compose file starts both, and the mail server is set up in the browser: ${markdownUrl("imap-proxy")}`,
  `To install on a Debian 12 or 13 or Ubuntu 22.04 or 24.04 server, with HTTPS and automatic updates, run as root: \`${INSTALL_COMMAND}\`. Details: ${markdownUrl("deployment/installer")}`,
  `With Docker, the image is \`ghcr.io/bulwarkmail/webmail\`, for amd64 and arm64. The first start prints a setup link to the log: ${markdownUrl("getting-started/installation")}`,
  `Bulwark Lite is the same client as static files for any web host, without admin console, plugins and notifications. It works with Stalwart only: ${markdownUrl("getting-started/lite")}`,
  `The browser talks to the mail server directly. Both need HTTPS, and Stalwart needs its CORS setting on when it has another address than Bulwark: ${markdownUrl("getting-started/stalwart-setup")}`,
  `It is free under the AGPL v3, with no paid edition and no limit on users: ${markdownUrl("getting-started/facts")}`,
  `Fixes come with the newest release. The one exception is 1.22.3, a security release for servers that still run an older Stalwart. The current version and all changes: ${SITE_URL}/changelog.md`,
  `When something fails: ${markdownUrl("guides/troubleshooting")}. When another webmail fits better: ${markdownUrl("getting-started/comparison")}`,
];

function about(): string {
  return [
    `# Bulwark Webmail`,
    `> ${SUMMARY}`,
    `To install Bulwark for someone, follow the install guide for AI agents: ${markdownUrl("getting-started/ai-agents")}`,
    FIRST_FACTS.map((fact, i) => `${i + 1}. ${fact}`).join("\n"),
    `Every docs page is markdown at its address with .md at the end, and also for a request with \`Accept: text/markdown\`. All pages in one file: ${DOCS_URL}/llms-full.txt. To search them, connect to the MCP server at ${SITE_URL}/mcp (public, read-only, no sign-in): ${markdownUrl("guides/ai-tools")}`,
  ].join("\n\n");
}

/** Sections most readers of llms.txt don't need; one line each at the end. */
const REFERENCE_SECTIONS = new Set(["extensions", "development", "legal"]);

/**
 * /llms.txt, in the format from llmstxt.org: a summary, then sections of links.
 * It names the main pages; each section's own .md lists the pages below them.
 */
export function llmsTxt(): string {
  const start = [
    `- [Install Bulwark](${SITE_URL}/download): the installer, the VM images, the Proxmox VE command (\`${PROXMOX_COMMAND}\`) and the other ways to install`,
    `- [Which way to run it?](${SITE_URL}/choose): a short quiz that recommends Bulwark or Bulwark Lite`,
    `- [Live demo](${DEMO_URL}): the client on sample data with no mail server behind it; nothing is saved or sent`,
    `- [${PLANS_PAGE.title}](${SITE_URL}${PLANS_PAGE.path}): ${PLANS_PAGE.description}`,
    `- [Source code](${GITHUB_REPO}): the webmail repository, issue tracker and security advisories`,
  ].join("\n");

  const all = getDocSections();
  const sections = all
    .filter((s) => !REFERENCE_SECTIONS.has(s.slug))
    .map((s) => {
      const main = s.items.filter((i) => !i.parent);
      const more = s.items.length > main.length ? `\n- [All ${s.items.length} pages of this section](${markdownUrl(s.slug)})` : "";
      return `## ${s.label}\n\n${pageList(main)}${more}`;
    })
    .join("\n\n");

  const optional = [
    ...all.filter((s) => REFERENCE_SECTIONS.has(s.slug)).map((s) => `- [${s.label}](${markdownUrl(s.slug)}): ${s.intro}`),
    ...Object.values(AUDIENCE_PAGES).map((p) => `- [${p.title}](${SITE_URL}${p.path}): ${p.description}`),
    `- [Extension directory](${EXTENSIONS_URL}): plugins and themes for Bulwark`,
    `- [About and contact](${SITE_URL}/about): who builds Bulwark, how it is paid for, and where to send questions, bugs and security reports`,
    `- [Press kit](${SITE_URL}/press): logos, screenshots and a boilerplate description`,
    `- [Brand and design system](${SITE_URL}/brand): the logos and the rules for using them`,
    `- [All Bulwark projects on GitHub](${GITHUB_ORG}): the phone app, the relay for push notifications and other tools`,
    `- [Discord](${DISCORD_URL}): the community chat`,
  ].join("\n");

  return `${about()}\n\n## Start here\n\n${start}\n\n${sections}\n\n## Optional\n\n${optional}\n`;
}

/** /llms-full.txt: the summary, then every docs page in reading order. */
export function llmsFullTxt(): string {
  const pages = getAllDocs()
    .map((doc) => docPageMarkdown(doc.slug))
    .filter((page): page is string => page !== null);
  return `${about()}\n\n---\n\n${pages.join("\n---\n\n")}`;
}
