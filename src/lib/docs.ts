import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeStringify from "rehype-stringify";
import rehypeSlug from "rehype-slug";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypeHighlight from "rehype-highlight";
import rehypeRaw from "rehype-raw";
import GithubSlugger from "github-slugger";
import { DOCS_NAV, navEntries } from "./docs-nav";
import { parseEdition, type DocEdition } from "./editions";
import { FIRST_BULWARK_FOR_STALWART_1 } from "./version";
import { rehypeFigures } from "./docs-figures";
import { rehypePictures } from "./docs-pictures";
import { rehypeScreenshots } from "./docs-screenshots";
import { rehypeDocsLinks } from "./docs-links";
import { rehypeSafeHtml } from "./safe-html";

const docsDirectory = path.join(process.cwd(), "docs");

type DocFile = { data: Record<string, unknown>; content: string };

// A running release never changes its docs, and a search reads all of them.
// In development the files are read each time, so an edit shows on reload.
const files = process.env.NODE_ENV === "production" ? new Map<string, DocFile>() : null;

/** Reads a docs file. {{BULWARK_VERSION}} becomes the constant in the body, title and description. */
function readDocFile(filePath: string): DocFile {
  const known = files?.get(filePath);
  if (known) return known;
  const expand = (text: string) => text.replaceAll("{{BULWARK_VERSION}}", FIRST_BULWARK_FOR_STALWART_1);
  const { data: raw, content } = matter(fs.readFileSync(filePath, "utf-8"));
  const data: Record<string, unknown> = { ...raw };
  for (const key of ["title", "description"]) {
    if (typeof data[key] === "string") data[key] = expand(data[key]);
  }
  const file = { data, content: expand(content) };
  files?.set(filePath, file);
  return file;
}

/** A front matter field that has to be text, or the fallback. */
const text = (value: unknown, fallback: string) => (typeof value === "string" ? value : fallback);

export interface DocHeading {
  text: string;
  id: string;
}

export { parseEdition } from "./editions";
export type { DocEdition } from "./editions";

export interface DocMeta {
  title: string;
  description: string;
  slug: string;
  /** The group it is listed in (lib/docs-nav.ts). */
  section: string;
  /** The page it is listed under, if any. */
  parent?: string;
  edition: DocEdition;
  /** One sentence for the note at the top of a page that applies to one edition. */
  editionNote?: string;
  /** Every ## heading is a question with its answer below (front matter `faq: true`). */
  faq?: boolean;
  headings: DocHeading[];
}

export interface Doc extends DocMeta {
  content: string;
  html: string;
}

export interface DocSection {
  slug: string;
  label: string;
  /** One paragraph for the section's own page. */
  intro: string;
  items: DocMeta[];
}

function noteOf(data: Record<string, unknown>): string | undefined {
  return typeof data.editionNote === "string" && data.editionNote.trim() ? data.editionNote.trim() : undefined;
}

/** The ## headings, with the ids rehype-slug gives them: it counts headings of every level when two have the same text. */
function extractHeadings(content: string): DocHeading[] {
  const slugger = new GithubSlugger();
  const headings: DocHeading[] = [];
  let fence: string | null = null;
  for (const line of content.split(/\r?\n/)) {
    const mark = line.match(/^\s*(`{3,}|~{3,})/)?.[1];
    if (mark && (fence === null || mark.startsWith(fence))) {
      fence = fence === null ? mark : null;
      continue;
    }
    const match = fence === null ? line.match(/^(#{1,6})\s+(.+?)\s*$/) : null;
    if (!match) continue;
    const id = slugger.slug(match[2]);
    if (match[1].length === 2) headings.push({ text: match[2].replace(/`/g, ""), id });
  }
  return headings;
}

/** The front matter of a page as the site uses it. A page for one edition has to say so in a note. */
function metaOf({ page, group, parent }: ReturnType<typeof navEntries>[number]): DocMeta {
  const { data, content } = readDocFile(path.join(docsDirectory, `${page}.md`));
  const edition = parseEdition(data.edition, page);
  const editionNote = noteOf(data);
  if (edition !== "both" && !editionNote) {
    throw new Error(`docs/${page}.md is for one edition (edition: ${edition}) and needs an editionNote that says so`);
  }
  return {
    title: text(data.title, page),
    description: text(data.description, ""),
    slug: page,
    section: group,
    parent,
    edition,
    editionNote,
    faq: data.faq === true,
    headings: extractHeadings(content),
  };
}

let catalog: DocMeta[] | null = null;

/** Every docs page in reading order: the order of lib/docs-nav.ts. */
export function getAllDocs(): DocMeta[] {
  if (catalog && files) return catalog;
  catalog = navEntries().map(metaOf);
  return catalog;
}

export function getDocSections(): DocSection[] {
  const docs = getAllDocs();
  return DOCS_NAV.map(({ slug, label, intro }) => ({ slug, label, intro, items: docs.filter((d) => d.section === slug) }));
}

/** A page's markdown with the version filled in, front matter split off. Null for an unknown slug. */
export function getDocSource(slug: string): { data: Record<string, unknown>; content: string } | null {
  if (!getAllDocs().some((d) => d.slug === slug)) return null;
  return readDocFile(path.join(docsDirectory, `${slug}.md`));
}

export async function getDocBySlug(slug: string): Promise<Doc | null> {
  const meta = getAllDocs().find((d) => d.slug === slug);
  if (!meta) return null;
  const { content } = readDocFile(path.join(docsDirectory, `${slug}.md`));

  const result = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeFigures)
    .use(rehypePictures)
    .use(rehypeRaw)
    .use(rehypeSafeHtml)
    .use(rehypeScreenshots)
    .use(rehypeDocsLinks)
    .use(rehypeSlug)
    .use(rehypeAutolinkHeadings, { behavior: "wrap" })
    .use(rehypeHighlight, { detect: true })
    .use(rehypeStringify)
    .process(content);

  return { ...meta, content, html: result.toString() };
}

export interface SearchResult {
  title: string;
  slug: string;
  section: string;
  sectionLabel: string;
  edition: DocEdition;
  heading?: { text: string; id: string };
  excerpt: string;
  score: number;
}

/** A page prepared for the search: its texts in lower case, and the parts below its ## headings. */
interface IndexedPage {
  doc: DocMeta;
  content: string;
  lower: { title: string; description: string; content: string };
  parts: { heading: DocHeading; body: string; lower: { heading: string; body: string } }[];
}

let index: IndexedPage[] | null = null;

/** Built on the first search and kept: the docs of a running release never change. */
function searchIndex(): IndexedPage[] {
  if (index && files) return index;
  index = getAllDocs().map((doc) => {
    const { content } = readDocFile(path.join(docsDirectory, `${doc.slug}.md`));
    return {
      doc,
      content,
      lower: { title: doc.title.toLowerCase(), description: doc.description.toLowerCase(), content: content.toLowerCase() },
      parts: splitBySections(content).flatMap(({ heading, body }) =>
        heading ? [{ heading, body, lower: { heading: heading.text.toLowerCase(), body: body.toLowerCase() } }] : [],
      ),
    };
  });
  return index;
}

/** Tokenize text into lowercase alphanumeric words */
function tokenize(text: string): string[] {
  return text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
}

// Words of a question that say nothing about its subject.
const FILLER = new Set(
  "an and are as at be by can could do does for from get has have how if in is it its me my of on or our please should that the their there this to was we what when where which who why will with would you your bulwark".split(" "),
);

/** The words of a query to look for. A query of filler words only keeps them. */
function searchTerms(query: string): string[] {
  const words = [...new Set(tokenize(query).filter((t) => t.length > 1))];
  const telling = words.filter((t) => !FILLER.has(t));
  return telling.length > 0 ? telling : words;
}

/** Strip markdown syntax for cleaner excerpt display */
function stripMarkdown(text: string): string {
  return text
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\*(.+?)\*/g, "$1")
    .replace(/`(.+?)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/\|/g, " ")
    .replace(/---+/g, "")
    .replace(/```[\s\S]*?```/g, "")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

/** Split markdown content by ## headings into sections */
function splitBySections(content: string): { heading: DocHeading | null; body: string }[] {
  const headings = extractHeadings(content);
  const sections: { heading: DocHeading | null; body: string }[] = [];
  let heading: DocHeading | null = null;
  let body: string[] = [];
  let fence: string | null = null;
  let next = 0;
  for (const line of content.split(/\r?\n/)) {
    const mark = line.match(/^\s*(`{3,}|~{3,})/)?.[1];
    if (mark && (fence === null || mark.startsWith(fence))) fence = fence === null ? mark : null;
    if (fence === null && !mark && /^##\s+\S/.test(line)) {
      sections.push({ heading, body: body.join("\n") });
      heading = headings[next++];
      body = [];
    } else {
      body.push(line);
    }
  }
  sections.push({ heading, body: body.join("\n") });
  return sections;
}

/** The questions and answers of a page with `faq: true`, as plain text for its structured data. */
export function questionsOf(content: string): { question: string; answer: string }[] {
  return splitBySections(content.replace(/\r\n?/g, "\n")).flatMap(({ heading, body }) =>
    heading ? [{ question: heading.text, answer: stripMarkdown(body).replace(/\s+/g, " ") }] : [],
  );
}

/** Build a context-rich excerpt around matching terms */
function buildExcerpt(text: string, terms: string[], maxLen = 140): string {
  const clean = stripMarkdown(text).replace(/\s+/g, " ").trim();
  const lower = clean.toLowerCase();

  // Find the position of the first matching term
  let bestPos = -1;
  for (const term of terms) {
    const idx = lower.indexOf(term);
    if (idx !== -1 && (bestPos === -1 || idx < bestPos)) {
      bestPos = idx;
    }
  }

  if (bestPos === -1) return clean.slice(0, maxLen) + (clean.length > maxLen ? "..." : "");

  const halfWindow = Math.floor(maxLen / 2);
  let start = Math.max(0, bestPos - halfWindow);
  let end = Math.min(clean.length, start + maxLen);
  if (end === clean.length) start = Math.max(0, end - maxLen);

  // Snap to word boundaries
  if (start > 0) {
    const spaceIdx = clean.indexOf(" ", start);
    if (spaceIdx !== -1 && spaceIdx < start + 15) start = spaceIdx + 1;
  }
  if (end < clean.length) {
    const spaceIdx = clean.lastIndexOf(" ", end);
    if (spaceIdx > end - 15) end = spaceIdx;
  }

  const excerpt = clean.slice(start, end);
  return (start > 0 ? "..." : "") + excerpt + (end < clean.length ? "..." : "");
}

/** How often the terms appear in a text that is in lower case, all together. */
function countTermHits(lower: string, terms: string[]): number {
  let count = 0;
  for (const term of terms) {
    for (let at = lower.indexOf(term); at !== -1; at = lower.indexOf(term, at + term.length)) count++;
  }
  return count;
}

const hasAll = (lower: string, terms: string[]) => terms.every((t) => lower.includes(t));
const hasAny = (lower: string, terms: string[]) => terms.some((t) => lower.includes(t));

/**
 * Full-text search over every docs page. Each hit carries its page's edition
 * so the dialog can tag pages that apply to Bulwark or Lite only.
 */
export function searchDocs(query: string): SearchResult[] {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const terms = searchTerms(trimmed);
  if (terms.length === 0) return [];

  // Pages with every word, or, when there are none, those with the most words.
  for (let needed = terms.length; needed >= Math.max(1, Math.ceil(terms.length / 2)); needed--) {
    const results = searchWith(trimmed, terms, needed);
    if (results.length > 0) return results;
  }
  return [];
}

/** The pages that hold at least `needed` of the terms, best first. */
function searchWith(trimmed: string, terms: string[], needed: number): SearchResult[] {
  const phrase = trimmed.toLowerCase();
  const results: SearchResult[] = [];

  for (const { doc, content, lower, parts } of searchIndex()) {
    const found = terms.filter((t) => lower.title.includes(t) || lower.description.includes(t) || lower.content.includes(t));
    if (found.length < needed) continue;
    const sectionLabel = DOCS_NAV.find((g) => g.slug === doc.section)?.label ?? "";
    const page = { title: doc.title, slug: doc.slug, section: doc.section, sectionLabel, edition: doc.edition };

    let score = Math.min(countTermHits(lower.content, terms), 20);
    if (hasAll(lower.title, terms)) score += 100;
    else score += 40 * terms.filter((t) => lower.title.includes(t)).length;
    if (lower.title.includes(phrase)) score += 50;
    if (lower.content.includes(phrase)) score += 10;
    if (hasAll(lower.description, terms)) score += 30;
    else if (hasAny(lower.description, terms)) score += 10;

    results.push({
      ...page,
      score,
      excerpt:
        hasAll(lower.description, terms) || !hasAny(lower.content, terms)
          ? doc.description || stripMarkdown(content).slice(0, 140)
          : buildExcerpt(content, terms),
    });

    // The parts of the page that are about it, to open right there.
    for (const part of parts) {
      let partScore = Math.min(countTermHits(part.lower.heading, terms) + countTermHits(part.lower.body, terms), 10);
      if (partScore === 0) continue;
      if (hasAll(part.lower.heading, terms)) partScore += 60;
      else if (hasAny(part.lower.heading, terms)) partScore += 25;
      if (hasAll(part.lower.body, terms)) partScore += 15;
      if (partScore > 10) results.push({ ...page, heading: part.heading, excerpt: buildExcerpt(part.body, terms), score: partScore });
    }
  }

  return results.sort((a, b) => b.score - a.score).slice(0, 15);
}
