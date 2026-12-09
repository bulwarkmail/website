// Run with: node --test src/lib/bw-account.test.mjs
// Node strips the types from bw-account.ts itself, so this needs no test runner.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  accountFromCookies,
  decodeAccount,
  initials,
  firstName,
  readCookie,
  signInUrl,
  accountMenu,
  avatarUrl,
  themeCookie,
  themeFromCookies,
} from "./bw-account.ts";

/** What the licence portal writes: base64url of the UTF-8 JSON, no padding. */
function encode(value) {
  const json = typeof value === "string" ? value : JSON.stringify(value);
  return Buffer.from(json, "utf8").toString("base64url");
}

test("decodes a valid hint", () => {
  assert.deepEqual(decodeAccount(encode({ v: 1, n: "Linus Rath", g: "linusrath" })), {
    name: "Linus Rath",
    github: "linusrath",
  });
  assert.deepEqual(decodeAccount(encode({ v: 1, n: "Jürgen Müller-Ødegård" })), {
    name: "Jürgen Müller-Ødegård",
  });
});

test("reads the hint out of document.cookie", () => {
  const value = encode({ v: 1, n: "Ada Lovelace" });
  assert.equal(accountFromCookies(`theme=dark; bw_account=${value}; other=1`)?.name, "Ada Lovelace");
  assert.equal(accountFromCookies("theme=dark; xbw_account=abc"), null);
  assert.equal(accountFromCookies(""), null);
  assert.equal(readCookie("a=1; bw_theme=dark", "bw_theme"), "dark");
});

test("rejects bad base64", () => {
  assert.equal(decodeAccount("not base64!"), null);
  assert.equal(decodeAccount("%7B%7D"), null);
  assert.equal(decodeAccount("a"), null);
  assert.equal(decodeAccount(""), null);
  assert.equal(decodeAccount(null), null);
  // Valid base64, but not UTF-8.
  assert.equal(decodeAccount(Buffer.from([0xff, 0xfe, 0xfd]).toString("base64url")), null);
  // Valid base64 and UTF-8, but not JSON.
  assert.equal(decodeAccount(encode("hello")), null);
});

test("rejects the wrong shape", () => {
  assert.equal(decodeAccount(encode([1, "Ada"])), null);
  assert.equal(decodeAccount(encode(null)), null);
  assert.equal(decodeAccount(encode(42)), null);
  assert.equal(decodeAccount(encode({ v: 1, n: 42 })), null);
  assert.equal(decodeAccount(encode({ v: 1, n: { first: "Ada" } })), null);
  assert.equal(decodeAccount(encode({ v: 1, n: "   " })), null);
  assert.equal(decodeAccount(encode({ v: 1, n: "Ada", g: 5 }))?.github, undefined);
});

test("rejects a missing or other version", () => {
  assert.equal(decodeAccount(encode({ n: "Ada" })), null);
  assert.equal(decodeAccount(encode({ v: "1", n: "Ada" })), null);
  assert.equal(decodeAccount(encode({ v: 2, n: "Ada" })), null);
});

test("cuts very long names to 60 characters", () => {
  const long = "Ä".repeat(500);
  const account = decodeAccount(encode({ v: 1, n: long }));
  assert.equal(Array.from(account.name).length, 60);
  assert.equal(decodeAccount("A".repeat(5000)), null);
  // Astral characters are not split in half.
  const emoji = decodeAccount(encode({ v: 1, n: "😀".repeat(80) }));
  assert.equal(emoji.name, "😀".repeat(60));
});

test("HTML in the name stays text", () => {
  const n = '<img src=x onerror="alert(1)"><b>Eve</b>';
  const account = decodeAccount(encode({ v: 1, n }));
  assert.equal(account.name, n);
  const html = renderToStaticMarkup(createElement("span", null, account.name));
  assert.ok(!html.includes("<img"));
  assert.ok(html.includes("&lt;img"));
});

test("initials are the first letters of the first and last word", () => {
  assert.equal(initials("Linus Rath"), "LR");
  assert.equal(initials("ada"), "A");
  assert.equal(initials("  mary  ann   van der berg "), "MB");
  assert.equal(initials("élodie östberg"), "ÉÖ");
  assert.equal(initials("😀 Smile"), "😀S");
  assert.equal(initials(""), "");
  assert.equal(firstName(" Linus Rath"), "Linus");
});

test("sign-in and sign-out come back to the current page", () => {
  const here = "https://bulwarkmail.org/docs/install?x=1#top";
  assert.equal(
    signInUrl(here),
    "https://license.bulwarkmail.org/api/auth/login?next=https%3A%2F%2Fbulwarkmail.org%2Fdocs%2Finstall%3Fx%3D1%23top"
  );
  const menu = accountMenu(here);
  assert.deepEqual(
    menu.map((e) => e.label),
    ["Account", "Extensions", "Sign-in and security", "Sign out"]
  );
  assert.equal(
    menu[3].href,
    "https://license.bulwarkmail.org/api/auth/signout?next=https%3A%2F%2Fbulwarkmail.org%2Fdocs%2Finstall%3Fx%3D1%23top"
  );
});

test("the theme cookie is shared on bulwarkmail.org and host-only elsewhere", () => {
  assert.equal(
    themeCookie("dark", "bulwarkmail.org"),
    "bw_theme=dark; Path=/; Max-Age=31536000; SameSite=Lax; Domain=bulwarkmail.org; Secure"
  );
  assert.match(themeCookie("light", "beta.bulwarkmail.org"), /Domain=bulwarkmail\.org; Secure$/);
  assert.equal(themeCookie("light", "localhost"), "bw_theme=light; Path=/; Max-Age=31536000; SameSite=Lax");
  assert.doesNotMatch(themeCookie("light", "evilbulwarkmail.org"), /Domain/);
  assert.match(themeCookie(null, "localhost"), /^bw_theme=; Path=\/; Max-Age=0/);
  assert.equal(themeFromCookies("bw_theme=dark"), "dark");
  assert.equal(themeFromCookies("bw_theme=purple"), null);
});

test("only a valid GitHub login gives a profile picture", () => {
  const ok = decodeAccount(encode({ v: 1, n: "Linus Rath", g: "rath-linus" }));
  assert.equal(avatarUrl(ok), "https://avatars.githubusercontent.com/rath-linus?s=48");
  assert.equal(avatarUrl({ name: "Ada" }), null);
  for (const g of ["../evil", "a/b", "-lead", "trail-", "dou--ble", "x".repeat(40), "a b", "evil.com", ""]) {
    const account = decodeAccount(encode({ v: 1, n: "Ada", g }));
    assert.equal(account?.github, undefined, g);
    assert.equal(avatarUrl(account), null, g);
  }
});
