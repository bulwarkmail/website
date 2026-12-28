// Run with: node --test src/lib/click-events.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { CLEAN_VISIT, copyEvent, linkEvent, track } from "./click-events.ts";

const HOME = "https://bulwarkmail.org/";

test("links are counted by where they lead", () => {
  assert.deepEqual(linkEvent("https://demo.bulwarkmail.org/", HOME), { name: "open-demo" });
  assert.deepEqual(linkEvent("https://extensions.bulwarkmail.org/plugins", HOME), { name: "open-extensions" });
  assert.deepEqual(linkEvent("https://bulwarkmail.org/#install", HOME), { name: "open-install", data: { to: "/#install" } });
  assert.deepEqual(linkEvent("https://bulwarkmail.org/download", `${HOME}homelab`), { name: "open-install", data: { to: "/download" } });
  assert.deepEqual(linkEvent("https://docs.bulwarkmail.org/getting-started/lite", HOME), { name: "open-install", data: { to: "/docs/getting-started/lite" } });
  assert.equal(linkEvent("https://docs.bulwarkmail.org/getting-started/lite", "https://docs.bulwarkmail.org/deployment/static"), null);
  assert.equal(linkEvent("https://docs.bulwarkmail.org/guides/admin", HOME), null);
  assert.equal(linkEvent("https://bulwarkmail.org/#faq", HOME), null);
  assert.equal(linkEvent("mailto:dev@bulwarkmail.org", HOME), null);
});

test("a GitHub link sends the project and its part, no issue numbers and no other owners", () => {
  const to = (href) => linkEvent(href, HOME)?.data?.to;
  assert.equal(to("https://github.com/bulwarkmail/webmail"), "webmail");
  assert.equal(to("https://github.com/bulwarkmail/webmail/issues/1234"), "webmail/issues");
  assert.equal(to("https://github.com/bulwarkmail"), "organisation");
  assert.equal(linkEvent("https://github.com/stalwartlabs/stalwart", HOME), null);
});

test("a copied block is counted by its install command only", () => {
  const command = (text) => copyEvent(text)?.data?.command;
  assert.equal(command("curl -fsSL https://bulwarkmail.org/install.sh | sh -s -- --hostname secret.example"), "installer");
  assert.equal(command("curl -fsSL https://bulwarkmail.org/install | bash"), "setup-script");
  assert.equal(command('bash -c "$(curl -fsSL https://bulwarkmail.org/proxmox.sh)"'), "proxmox");
  assert.equal(command("docker run -d --name bulwark \\\n  ghcr.io/bulwarkmail/webmail:latest"), "docker");
  assert.equal(command("services:\n  bulwark:\n    image: ghcr.io/bulwarkmail/webmail:1"), "compose");
  assert.equal(command("curl -fsSLO https://raw.githubusercontent.com/bulwarkmail/legacy-proxy/main/compose.yml"), "legacy-proxy");
  assert.equal(copyEvent("docker logs bulwark"), null);
});

test("counting never throws, with or without Umami", () => {
  globalThis.window = {};
  track({ name: "open-demo" });
  globalThis.window = { umami: { track() { throw new Error("blocked"); } } };
  track({ name: "open-demo" });
  delete globalThis.window;
});

test("an address loses its query except utm_ tags before it is sent", () => {
  const win = {};
  new Function("window", "location", CLEAN_VISIT)(win, { origin: "https://bulwarkmail.org" });
  const clean = (url, referrer = "") => win.bwCleanVisit("event", { url, referrer });
  assert.equal(clean("https://bulwarkmail.org/support/confirm?t=secret").url, "https://bulwarkmail.org/support/confirm");
  assert.equal(
    clean("https://bulwarkmail.org/download?utm_source=demo&gclid=1#install").url,
    "https://bulwarkmail.org/download?utm_source=demo#install",
  );
  assert.equal(clean("https://bulwarkmail.org/", "/support/confirm?t=secret").referrer, "/support/confirm");
  assert.equal(clean("https://bulwarkmail.org/", "https://example.org/a?q=ada").referrer, "https://example.org/a");
  assert.equal(clean("https://bulwarkmail.org/").referrer, "");
});

test("a page on the docs host is counted under /docs, as before it had its own host", () => {
  const win = {};
  new Function("window", "location", CLEAN_VISIT)(win, { origin: "https://docs.bulwarkmail.org", hostname: "docs.bulwarkmail.org" });
  const sent = (url) => win.bwCleanVisit("event", { url, referrer: "" }).url;
  assert.equal(sent("/"), "/docs");
  assert.equal(sent("/guides/admin?q=ada#roles"), "/docs/guides/admin#roles");
  assert.equal(sent("https://docs.bulwarkmail.org/guides"), "https://docs.bulwarkmail.org/docs/guides");
});
