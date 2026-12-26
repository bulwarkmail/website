// Run with `npm test`.
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { latestReleaseFile, releaseFileUrl } from "./release-files.ts";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

const release = (tag, extra = {}) => ({ tag_name: tag, published_at: "2026-12-01T00:00:00Z", html_url: "", body: "", draft: false, prerelease: false, ...extra });

/** Answers GitHub's list of releases with `releases`, and a file with its own address. */
function github(releases) {
  globalThis.fetch = async (url) => {
    if (String(url).startsWith("https://api.github.com/")) return releases ? Response.json(releases) : new Response("", { status: 403 });
    return new Response(String(url));
  };
}

test("a file comes from the tag of the latest release", async () => {
  github([release("1.25.0"), release("1.26.0-beta.1", { prerelease: true }), release("1.25.2")]);
  const res = await latestReleaseFile("setup.sh");
  assert.equal(await res.text(), "https://raw.githubusercontent.com/bulwarkmail/webmail/1.25.2/setup.sh");
  assert.equal(res.headers.get("x-bulwark-release"), "1.25.2");
});

test("without a release there is no file, not one from the main branch", async () => {
  for (const releases of [null, [], [release("../main")]]) {
    github(releases);
    assert.equal((await latestReleaseFile("setup.sh")).status, 502);
  }
  assert.equal(releaseFileUrl("main", "setup.sh"), null);
});
