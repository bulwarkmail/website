// Run with `npm test`.
import assert from "node:assert/strict";
import { test } from "node:test";
import rehypeRaw from "rehype-raw";
import rehypeStringify from "rehype-stringify";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { releaseHtml } from "./releases.ts";
import { rehypeSafeHtml } from "./safe-html.ts";

/** Markdown with HTML in it, as the docs pages are rendered. */
const docs = async (markdown) =>
  String(await unified().use(remarkParse).use(remarkRehype, { allowDangerousHtml: true }).use(rehypeRaw).use(rehypeSafeHtml).use(rehypeStringify).process(markdown));

test("release notes keep their links, and only to web, mail and page addresses", async () => {
  for (const link of ["https://example.org/a", "mailto:dev@example.org", "/docs/guides", "#fixes", "//example.org/a", "guides/a:b"]) {
    assert.match(await releaseHtml(`[see](${link})`), /<a href="/, link);
  }
  assert.match(await releaseHtml("https://example.org/bare"), /<a href="https:\/\/example\.org\/bare"/);
  for (const link of ["javascript:alert(1)", "JaVaScRiPt:alert(1)", "<java\tscript:alert(1)>", "java&#10;script:alert(1)", "&#1;javascript:alert(1)", "data:text/html,x", "vbscript:x"]) {
    assert.doesNotMatch(await releaseHtml(`[see](${link})`), /href/, link);
  }
  assert.doesNotMatch(await releaseHtml("[see][1]\n\n[1]: javascript:alert(1)"), /href/);
  assert.doesNotMatch(await releaseHtml("![x](javascript:alert(1))"), /src/);
});

test("the HTML in a docs page stays, without what runs by itself", async () => {
  const kept = '<details open><summary>More</summary><p>Text <b>bold</b> <img src="/screenshots/a.webp" alt="A" width="10"></p></details>';
  assert.equal(await docs(kept), kept);
  const diagram = '<figure><svg><style>.a { fill: red; }</style><path class="a" d="M0 0"></path></svg></figure>';
  assert.equal(await docs(diagram), diagram);
  const html = await docs('<div onclick="x()"><img src="a.png" onerror="x()"><a href=" java\nscript:x()">a</a><script>x()</script><iframe src="https://example.org"></iframe></div>');
  assert.equal(html, '<div><img src="a.png"><a>a</a></div>');
});
