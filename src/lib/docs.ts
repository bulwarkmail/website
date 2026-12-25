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
import { parseEdition, type DocEdition } from "./editions";
import { FIRST_BULWARK_FOR_STALWART_1 } from "./version";
import { rehypeFigures } from "./docs-figures";
import { rehypeScreenshots } from "./docs-screenshots";
import { rehypeDocsLinks } from "./docs-links";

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
const orderOf = (value: unknown) => (typeof value === "number" ? value : 99);

export interface DocHeading {
  text: string;
  id: string;
}

export { parseEdition } from "./editions";
export type { DocEdition } from "./editions";

export interface DocMeta {
  title: string;
  description: string;
  order: number;
  slug: string;
  section: string;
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
  order: number;
  /** One paragraph for the section's own page. */
  intro: string;
  items: DocMeta[];
}

function noteOf(data: Record<string, unknown>): string | undefined {
  return typeof data.editionNote === "string" && data.editionNote.trim() ? data.editionNote.trim() : undefined;
}

function extractHeadings(content: string): DocHeading[] {
  const slugger = new GithubSlugger();
  const headings: DocHeading[] = [];
  const lines = content.split("\n");
  let inCodeBlock = false;
  for (const line of lines) {
    const trimmedLine = line.replace(/\r$/, "");
    if (trimmedLine.startsWith("```")) {
      inCodeBlock = !inCodeBlock;
      continue;
    }
    if (inCodeBlock) continue;
    const match = trimmedLine.match(/^##\s+(.+)$/);
    if (match) {
      const text = match[1].trim();
      headings.push({ text, id: slugger.slug(text) });
    }
  }
  return headings;
}

// `intro` is the one paragraph on the section's own page, /docs/<section>.
const SECTION_LABELS: Record<string, { label: string; order: number; intro: string }> = {
  "getting-started": {
    label: "Getting started",
    order: 1,
    intro:
      "Start here. What Bulwark is, the Stalwart settings it needs, installing Bulwark or Bulwark Lite, and the configuration you set once it runs.",
  },
  features: {
    label: "Features",
    order: 2,
    intro:
      "What people can do in Bulwark: mail, calendar, contacts and files, the phone app and the web app, and the accessibility settings.",
  },
  deployment: {
    label: "Deployment",
    order: 3,
    intro:
      "Ways to run Bulwark on your own servers: the installer with automatic updates, the VM image and Proxmox VE, static files, Docker and Compose, Stalwart's application install, Kubernetes or a manual install, and how to update each one.",
  },
  guides: {
    label: "Guides",
    order: 4,
    intro:
      "Tasks step by step, for the people who use Bulwark and for the admins who run it: the admin console and the organisation settings, sign-in and security, plugins and troubleshooting.",
  },
  extensions: {
    label: "Extensions",
    order: 5,
    intro:
      "Build plugins and themes for Bulwark and publish them in the extension directory: the manifest, the directory's API, the review rules and updates.",
  },
  development: {
    label: "Development",
    order: 6,
    intro: "Work on Bulwark itself: set up a development environment, run the tests and find your way around the code.",
  },
  legal: {
    label: "Legal",
    order: 8,
    intro:
      "What the Bulwark project collects and why, what the anonymous usage telemetry sends, and what accessibility law asks of you if you host Bulwark in Germany or the EU.",
  },
};

function getSectionMeta(sectionSlug: string) {
  return (
    SECTION_LABELS[sectionSlug] ?? {
      label: sectionSlug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      order: 99,
      intro: "",
    }
  );
}

export function getAllDocs(): DocMeta[] {
  const sections = fs.readdirSync(docsDirectory, { withFileTypes: true });
  const docs: DocMeta[] = [];

  for (const section of sections) {
    if (!section.isDirectory()) continue;
    const sectionPath = path.join(docsDirectory, section.name);
    const entries = fs.readdirSync(sectionPath, { withFileTypes: true });

    for (const entry of entries) {
      if (entry.isFile() && entry.name.endsWith(".md")) {
        const { data, content } = readDocFile(path.join(sectionPath, entry.name));

        docs.push({
          title: text(data.title, entry.name.replace(".md", "")),
          description: text(data.description, ""),
          order: orderOf(data.order),
          slug: `${section.name}/${entry.name.replace(".md", "")}`,
          section: section.name,
          edition: parseEdition(data.edition),
          editionNote: noteOf(data),
          headings: extractHeadings(content),
        });
      } else if (entry.isDirectory()) {
        // Subpages: docs/<section>/<parent>/<child>.md
        const parentSlug = `${section.name}/${entry.name}`;
        const subPath = path.join(sectionPath, entry.name);
        const subFiles = fs.readdirSync(subPath);

        for (const subFile of subFiles) {
          if (!subFile.endsWith(".md")) continue;
          const { data, content: subContent } = readDocFile(path.join(subPath, subFile));

          docs.push({
            title: text(data.title, subFile.replace(".md", "")),
            description: text(data.description, ""),
            order: orderOf(data.order),
            slug: `${section.name}/${entry.name}/${subFile.replace(".md", "")}`,
            section: section.name,
            parent: parentSlug,
            edition: parseEdition(data.edition),
            editionNote: noteOf(data),
            headings: extractHeadings(subContent),
          });
        }
      }
    }
  }

  return docs.sort((a, b) => a.order - b.order);
}

export function getDocSections(): DocSection[] {
  const docs = getAllDocs();
  const sectionMap = new Map<string, DocMeta[]>();

  for (const doc of docs) {
    const items = sectionMap.get(doc.section) ?? [];
    items.push(doc);
    sectionMap.set(doc.section, items);
  }

  const sections: DocSection[] = [];
  for (const [slug, items] of sectionMap) {
    const meta = getSectionMeta(slug);
    sections.push({
      slug,
      label: meta.label,
      order: meta.order,
      intro: meta.intro,
      // Children carry their own 1, 2, 3, so sorting by order alone would mix
      // them in with the top-level pages. Keep each child under its parent.
      items: inSidebarOrder(items),
    });
  }

  return sections.sort((a, b) => a.order - b.order);
}

/**
 * A section's pages as the sidebar shows them: top-level pages by order, each
 * followed by its children by order.
 */
export function inSidebarOrder(items: DocMeta[]): DocMeta[] {
  const byOrder = (a: DocMeta, b: DocMeta) => a.order - b.order;
  const topLevel = items.filter((i) => !i.parent).sort(byOrder);
  const ordered = topLevel.flatMap((parent) => [
    parent,
    ...items.filter((c) => c.parent === parent.slug).sort(byOrder),
  ]);
  // Children whose parent page is missing still get a place, at the end.
  const orphans = items.filter((i) => i.parent && !topLevel.some((p) => p.slug === i.parent)).sort(byOrder);
  return [...ordered, ...orphans];
}

/** Every docs page in reading order: sections in order, each in sidebar order. */
export function getReadingOrder(): DocMeta[] {
  return getDocSections().flatMap((s) => s.items);
}

/** A page's markdown with the version filled in, front matter split off. Null for an unknown slug. */
export function getDocSource(slug: string): { data: Record<string, unknown>; content: string } | null {
  if (!getAllDocs().some((d) => d.slug === slug)) return null;
  return readDocFile(path.join(docsDirectory, `${slug}.md`));
}

export async function getDocBySlug(slug: string): Promise<Doc | null> {
  const filePath = path.join(docsDirectory, `${slug}.md`);

  if (!fs.existsSync(filePath)) return null;

  const { data, content } = readDocFile(filePath);

  const result = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeFigures)
    .use(rehypeRaw)
    .use(rehypeScreenshots)
    .use(rehypeDocsLinks)
    .use(rehypeSlug)
    .use(rehypeAutolinkHeadings, { behavior: "wrap" })
    .use(rehypeHighlight, { detect: true })
    .use(rehypeStringify)
    .process(content);

  const parts = slug.split("/");
  const section = parts[0];

  return {
    title: text(data.title, ""),
    description: text(data.description, ""),
    order: orderOf(data.order),
    slug,
    section,
    parent: parts.length === 3 ? `${parts[0]}/${parts[1]}` : undefined,
    edition: parseEdition(data.edition),
    editionNote: noteOf(data),
    faq: data.faq === true,
    content,
    html: result.toString(),
    headings: extractHeadings(content),
  };
}

export interface SearchResult {
  title: string;
  slug: string;
  section: string;
  edition: DocEdition;
  heading?: { text: string; id: string };
  excerpt: string;
  score: number;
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
  const slugger = new GithubSlugger();
  const sections: { heading: DocHeading | null; body: string }[] = [];
  const lines = content.split("\n");
  let currentHeading: DocHeading | null = null;
  let currentBody: string[] = [];
  let inCodeBlock = false;

  for (const line of lines) {
    const trimmed = line.replace(/\r$/, "");
    if (trimmed.startsWith("```")) {
      inCodeBlock = !inCodeBlock;
      currentBody.push(line);
      continue;
    }
    if (inCodeBlock) {
      currentBody.push(line);
      continue;
    }
    const match = trimmed.match(/^##\s+(.+)$/);
    if (match) {
      // Save previous section
      sections.push({ heading: currentHeading, body: currentBody.join("\n") });
      const text = match[1].trim();
      currentHeading = { text, id: slugger.slug(text) };
      currentBody = [];
    } else {
      currentBody.push(line);
    }
  }
  sections.push({ heading: currentHeading, body: currentBody.join("\n") });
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

/** Count how many times terms appear in text (sum of per-term occurrences) */
function countTermHits(text: string, terms: string[]): number {
  const lower = text.toLowerCase();
  let count = 0;
  for (const term of terms) {
    let idx = 0;
    while (true) {
      idx = lower.indexOf(term, idx);
      if (idx === -1) break;
      count++;
      idx += term.length;
    }
  }
  return count;
}

/** Check if all terms appear in the given text */
function allTermsMatch(text: string, terms: string[]): boolean {
  const lower = text.toLowerCase();
  return terms.every((t) => lower.includes(t));
}

/** Check if any term appears in the given text */
function anyTermMatch(text: string, terms: string[]): boolean {
  const lower = text.toLowerCase();
  return terms.some((t) => lower.includes(t));
}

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
  const docs = getAllDocs();
  const results: SearchResult[] = [];

  for (const doc of docs) {
    const { content } = readDocFile(path.join(docsDirectory, `${doc.slug}.md`));

    const titleText = doc.title;
    const descText = doc.description;
    const fullText = `${titleText} ${descText} ${content}`;

    const lower = fullText.toLowerCase();
    if (terms.filter((t) => lower.includes(t)).length < needed) continue;

    // Score the document overall
    let docScore = 0;

    // Title scoring (highest weight)
    if (allTermsMatch(titleText, terms)) {
      docScore += 100;
    } else if (anyTermMatch(titleText, terms)) {
      docScore += 40 * terms.filter((t) => titleText.toLowerCase().includes(t)).length;
    }

    // Exact phrase match bonus
    if (titleText.toLowerCase().includes(trimmed.toLowerCase())) {
      docScore += 50;
    }
    if (content.toLowerCase().includes(trimmed.toLowerCase())) {
      docScore += 10;
    }

    // Description scoring
    if (allTermsMatch(descText, terms)) {
      docScore += 30;
    } else if (anyTermMatch(descText, terms)) {
      docScore += 10;
    }

    // Content frequency scoring
    docScore += Math.min(countTermHits(content, terms), 20);

    // Add a result for the document itself
    const docExcerpt = allTermsMatch(descText, terms) || !anyTermMatch(content, terms)
      ? descText || stripMarkdown(content).slice(0, 140)
      : buildExcerpt(content, terms);
    results.push({
      title: doc.title,
      slug: doc.slug,
      section: doc.section,
      edition: doc.edition,
      excerpt: docExcerpt,
      score: docScore,
    });

    // Also check individual heading sections for deep-link results
    const sections = splitBySections(content);
    for (const sec of sections) {
      if (!sec.heading) continue;
      const sectionText = `${sec.heading.text} ${sec.body}`;
      if (!anyTermMatch(sectionText, terms)) continue;

      let headingScore = 0;
      if (allTermsMatch(sec.heading.text, terms)) {
        headingScore += 60;
      } else if (anyTermMatch(sec.heading.text, terms)) {
        headingScore += 25;
      }
      if (allTermsMatch(sec.body, terms)) {
        headingScore += 15;
      }
      headingScore += Math.min(countTermHits(sectionText, terms), 10);

      // Only add heading result if it's specifically relevant (not just general doc match)
      if (headingScore > 10) {
        results.push({
          title: doc.title,
          slug: doc.slug,
          section: doc.section,
          edition: doc.edition,
          heading: sec.heading,
          excerpt: buildExcerpt(sec.body, terms),
          score: headingScore,
        });
      }
    }
  }

  // Deduplicate: if a heading result and its parent doc result overlap closely, keep the better one
  const deduped = new Map<string, SearchResult>();
  for (const r of results) {
    const key = r.heading ? `${r.slug}#${r.heading.id}` : r.slug;
    const existing = deduped.get(key);
    if (!existing || r.score > existing.score) {
      deduped.set(key, r);
    }
  }

  return Array.from(deduped.values())
    .sort((a, b) => b.score - a.score)
    .slice(0, 15);
}
