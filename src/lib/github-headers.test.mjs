// Run with `npm test`.
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { fetchReleases } from "./releases.ts";

const realFetch = globalThis.fetch;
const realToken = process.env.GITHUB_TOKEN;
afterEach(() => {
  globalThis.fetch = realFetch;
  if (realToken === undefined) delete process.env.GITHUB_TOKEN;
  else process.env.GITHUB_TOKEN = realToken;
});

test("a build asks GitHub with its token, the server without one asks as anybody", async () => {
  const seen = [];
  globalThis.fetch = async (_url, init) => {
    seen.push(init.headers.Authorization);
    return Response.json([]);
  };
  process.env.GITHUB_TOKEN = "t0";
  await fetchReleases();
  delete process.env.GITHUB_TOKEN;
  await fetchReleases();
  assert.deepEqual(seen, ["Bearer t0", undefined]);
});
