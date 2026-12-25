// Run with: node --test src/lib/docs-links.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import rehypeRaw from "rehype-raw";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { MOVED_HEADINGS, MOVED_PAGES } from "./docs-moves.ts";
import { MAIN_SITE, route } from "./routing.ts";
import { DOCS_URL } from "./site.ts";

const ROOT = path.join(import.meta.dirname, "..", "..");
const DOCS = path.join(ROOT, "docs");
const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkRehype, { allowDangerousHtml: true })
  .use(rehypeRaw)
  .use(rehypeSlug);

/** Every page: the ids on it and the links in it. */
const pages = new Map();
for (const file of readdirSync(DOCS, { recursive: true })) {
  if (!file.endsWith(".md")) continue;
  const slug = file.replaceAll("\\", "/").replace(/\.md$/, "");
  const tree = processor.runSync(processor.parse(matter(readFileSync(path.join(DOCS, file), "utf-8")).content));
  const ids = new Set();
  const links = [];
  const walk = (node) => {
    if (node.properties?.id) ids.add(String(node.properties.id));
    if (node.tagName === "a" && typeof node.properties.href === "string") links.push(node.properties.href);
    node.children?.forEach(walk);
  };
  walk(tree);
  pages.set(slug, { ids, links });
}
const sections = new Set([...pages.keys()].map((slug) => slug.split("/")[0]));

/** Why a place in the docs doesn't exist, or null. `target` is "guides/admin#sign-in". */
function missing(target) {
  const [slug, hash] = target.split("#");
  if (slug === "" || sections.has(slug)) return null;
  if (!pages.has(slug)) return "no such page";
  if (!hash || pages.get(slug).ids.has(decodeURIComponent(hash))) return null;
  return Object.hasOwn(MOVED_HEADINGS, `${slug}#${hash}`) ? null : "no such heading";
}

test("every address other repositories link to reaches its page and its heading in one redirect", () => {
  const list = readFileSync(path.join(import.meta.dirname, "linked-addresses.txt"), "utf-8");
  const addresses = list.split(/\r?\n/).filter((l) => l.startsWith("https://")).map((l) => l.split(/\s+/)[0]);
  assert.ok(addresses.length > 80);
  const wrong = [];
  for (const address of addresses) {
    const url = new URL(address);
    for (const suffix of ["", ".md"]) {
      if (suffix && url.pathname === "/docs") continue;
      const found = route({ host: url.host, path: url.pathname + suffix });
      const target = new URL(found.redirect);
      const again = route({ host: target.host, path: target.pathname });
      if (`${target.protocol}//${target.host}` !== DOCS_URL || (again && "redirect" in again)) wrong.push(`${address}${suffix}: ${found.redirect}`);
      // A browser keeps the fragment of the address it was sent away from.
      const why = missing(target.pathname.slice(1).replace(/\.md$/, "") + (target.hash || url.hash));
      if (why) wrong.push(`${address}${suffix}: ${why}`);
    }
  }
  assert.deepEqual(wrong, []);
});

test("every moved page and heading leads to one that exists, without a second move", () => {
  const wrong = [];
  for (const [from, to] of Object.entries(MOVED_PAGES)) {
    if (pages.has(from)) wrong.push(`${from} still exists`);
    if (to.startsWith("/")) {
      if (!MAIN_SITE.includes(to.slice(1))) wrong.push(`${from} -> ${to}: no such page`);
      continue;
    }
    const why = missing(to) ?? (Object.hasOwn(MOVED_PAGES, to.split("#")[0]) ? "moved itself" : null);
    if (why) wrong.push(`${from} -> ${to}: ${why}`);
  }
  for (const [from, to] of Object.entries(MOVED_HEADINGS)) {
    const [slug, hash] = from.split("#");
    if (!pages.has(slug)) wrong.push(`${from}: no such page`);
    else if (pages.get(slug).ids.has(hash)) wrong.push(`${from} is still on its page`);
    const [page, id] = to.split("#");
    if (!pages.get(page)?.ids.has(id)) wrong.push(`${from} -> ${to}: no such heading`);
  }
  assert.deepEqual(wrong, []);
});

test("every link in the docs leads to a page, a heading or a file that exists", () => {
  const wrong = [];
  for (const [slug, page] of pages) {
    for (const href of page.links) {
      if (href.startsWith("#")) {
        if (!page.ids.has(decodeURIComponent(href.slice(1)))) wrong.push(`${slug}: ${href}`);
        continue;
      }
      if (!href.startsWith("/")) continue;
      const docs = href.match(/^\/docs(?:\/([^?]*))?$/);
      if (docs) {
        const target = docs[1] ?? "";
        const why = missing(target) ?? (Object.hasOwn(MOVED_HEADINGS, target) ? "moved, link the new place" : null);
        if (why) wrong.push(`${slug}: ${href} (${why})`);
      } else if (!MAIN_SITE.includes(href.slice(1).split(/[/#?]/)[0]) && !existsSync(path.join(ROOT, "public", href))) {
        wrong.push(`${slug}: ${href}`);
      }
    }
  }
  assert.deepEqual(wrong, []);
});

test("every docs link in the source of the site leads to a page and a heading that exist", () => {
  const wrong = [];
  for (const file of readdirSync(path.join(ROOT, "src"), { recursive: true })) {
    if (!/\.tsx?$/.test(file)) continue;
    const text = readFileSync(path.join(ROOT, "src", file), "utf-8");
    for (const [, target] of text.matchAll(/["'`]\/docs\/([a-z0-9/-]+(?:#[a-z0-9-]+)?)["'`]/g)) {
      const why = missing(target) ?? (Object.hasOwn(MOVED_HEADINGS, target) ? "moved, link the new place" : null);
      if (why) wrong.push(`${file}: /docs/${target} (${why})`);
    }
  }
  assert.deepEqual(wrong, []);
});
