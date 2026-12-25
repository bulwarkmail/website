// Run with: node --test src/lib/site.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { newestVersionFirst } from "./version.ts";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { DOCS_URL, SITE_URL, siteUrl } from "./site.ts";

const ROOT = path.join(import.meta.dirname, "..", "..");

test("siteUrl sends docs paths to DOCS_URL and the rest to the site", () => {
  assert.equal(siteUrl("/docs"), DOCS_URL);
  assert.equal(siteUrl("/docs/guides/x.md#part"), `${DOCS_URL}/guides/x.md#part`);
  assert.equal(siteUrl("/download"), `${SITE_URL}/download`);
  assert.equal(siteUrl("/docsearch"), `${SITE_URL}/docsearch`);
});

// The docs can move to another address by changing DOCS_URL only as long as
// nothing spells their address out.
test("no source file or docs page writes the address of a docs page itself", () => {
  const spelledOut = /SITE_URL\}\/docs|SITE_URL\s*\+\s*["'`]\/docs|bulwarkmail\.org\/docs(?=[/"'`)\s.#?]|$)/m;
  const found = [];
  for (const [dir, ext] of [["src", /(?<!\.test)\.(ts|tsx|mjs)$/], ["docs", /\.md$/]]) {
    for (const file of readdirSync(path.join(ROOT, dir), { recursive: true })) {
      if (!ext.test(file) || path.join(dir, file) === path.join("src", "lib", "site.ts")) continue;
      if (spelledOut.test(readFileSync(path.join(ROOT, dir, file), "utf-8"))) found.push(path.join(dir, file));
    }
  }
  assert.deepEqual(found, []);
});

test("a fix for an older line doesn't become the current release", () => {
  assert.deepEqual(["1.22.3", "1.9.2", "1.25.1", "1.25.0", "1.10.0"].sort(newestVersionFirst), ["1.25.1", "1.25.0", "1.22.3", "1.10.0", "1.9.2"]);
});
