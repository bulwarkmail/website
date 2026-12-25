// Run with: node --test src/lib/routing.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { MAIN_SITE, route } from "./routing.ts";

const SITE = "https://bulwarkmail.org";
const DOCS = "https://docs.bulwarkmail.org";
const main = (path, rest = {}) => route({ host: "bulwarkmail.org", path, ...rest });
const docs = (path, rest = {}) => route({ host: "docs.bulwarkmail.org", path, ...rest });

test("every old docs address goes to the docs host in one step, with its query", () => {
  for (const at of [main, docs]) {
    assert.deepEqual(at("/docs"), { redirect: `${DOCS}/` });
    assert.deepEqual(at("/docs/"), { redirect: `${DOCS}/` });
    assert.deepEqual(at("/docs.md"), { redirect: `${DOCS}/llms.txt` });
    assert.deepEqual(at("/docs/guides"), { redirect: `${DOCS}/guides` });
    assert.deepEqual(at("/docs/guides/admin/", { query: "?a=1&b=2" }), { redirect: `${DOCS}/guides/admin?a=1&b=2` });
    assert.deepEqual(at("/docs/guides/admin.md"), { redirect: `${DOCS}/guides/admin.md` });
  }
  assert.deepEqual(main("/", { query: "?edition=lite" }), { redirect: `${DOCS}/getting-started/lite` });
  assert.equal(main("/", { query: "?edition=full" }), null);
});

test("a page that moved is reached in the same step", () => {
  assert.deepEqual(main("/docs/licensing"), { redirect: `${DOCS}/guides/licensing` });
  assert.deepEqual(main("/docs/licensing.md"), { redirect: `${DOCS}/guides/licensing.md` });
  assert.deepEqual(docs("/licensing"), { redirect: `${DOCS}/guides/licensing` });
  assert.deepEqual(main("/docs/branding/guidelines"), { redirect: `${SITE}/brand` });
  // Not a moved page, only the name of something every object has.
  assert.deepEqual(main("/docs/constructor"), { redirect: `${DOCS}/constructor` });
});

test("the docs host serves pages, markdown and its own robots.txt and sitemap", () => {
  assert.deepEqual(docs("/"), { serve: "page" });
  assert.deepEqual(docs("/guides/admin"), { serve: "page" });
  assert.deepEqual(docs("/guides/admin.md"), { serve: "markdown-file" });
  assert.deepEqual(docs("/guides/admin", { accept: "text/markdown, text/html;q=0.9, */*;q=0.1" }), { serve: "markdown" });
  assert.deepEqual(docs("/", { accept: "text/markdown" }), { serve: "markdown" });
  assert.deepEqual(docs("/guides/admin", { accept: "text/html,application/xhtml+xml,*/*;q=0.8" }), { serve: "page" });
  assert.deepEqual(docs("/guides/admin", { accept: "*/*" }), { serve: "page" });
  assert.deepEqual(docs("/sitemap.xml"), { serve: "file" });
  assert.deepEqual(docs("/robots.txt"), { serve: "file" });
  for (const shared of ["/llms.txt", "/llms-full.txt", "/api/docs-search", "/_next/static/a.js", "/_img/a.1.webp", "/favicon.ico", "/og-full.png", "/admin-v1.openapi.json"]) {
    assert.equal(docs(shared), null, shared);
  }
});

test("a page of the main site opened on the docs host goes to the main site", () => {
  assert.deepEqual(docs("/download", { query: "?x=1" }), { redirect: `${SITE}/download?x=1` });
  assert.deepEqual(docs("/support/confirm"), { redirect: `${SITE}/support/confirm` });
  assert.deepEqual(docs("/mcp"), { redirect: `${SITE}/mcp` });
  assert.deepEqual(docs("/api/support-signup"), { redirect: `${SITE}/api/support-signup` });
  assert.equal(main("/download"), null);
  assert.equal(main("/mcp"), null);
});

test("a path can't send anyone to another site", () => {
  for (const path of ["//evil.example", "/docs//evil.example", "/docs/@evil.example", "//evil.example/", "/docs/..//evil.example"]) {
    for (const at of [main, docs]) {
      const found = at(path);
      if (found && "redirect" in found) assert.match(new URL(found.redirect).hostname, /^(docs\.)?bulwarkmail\.org$/, path);
    }
  }
});

test("the host is read without its port and case; an unknown one is the main site", () => {
  assert.deepEqual(route({ host: "DOCS.bulwarkmail.org:443", path: "/guides" }), { serve: "page" });
  assert.equal(route({ host: "127.0.0.1:3100", path: "/" }), null);
  assert.equal(route({ host: "docs.bulwarkmail.org.evil.example", path: "/" }), null);
});

// A new page of the main site has to be named in MAIN_SITE, and must not share
// its name with a group of docs pages.
test("the list of the main site's pages is complete", () => {
  const root = path.join(import.meta.dirname, "..", "..");
  const app = path.join(root, "src", "app");
  const known = new Set([...MAIN_SITE, "docs", "docs-md", "docs-files", "llms.txt", "llms-full.txt", "robots.txt", ".well-known"]);
  const pages = readdirSync(app, { withFileTypes: true }).filter((e) => e.isDirectory() && e.name !== "fonts").map((e) => e.name);
  assert.deepEqual(pages.filter((name) => !known.has(name)), []);
  assert.deepEqual(MAIN_SITE.filter((name) => existsSync(path.join(root, "docs", name))), []);
});
