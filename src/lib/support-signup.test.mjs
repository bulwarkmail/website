// Run with: node --test src/lib/support-signup.test.mjs
// Node strips the types from the .ts files itself, so this needs no test runner.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm, utimes, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { CONFIRM_DAYS, confirmationMail, parseSignup, signupMail } from "./support-signup.ts";
import { addPending, confirmPending, getPending, prunePending, removePending } from "./support-signup-store.ts";
import { createLimiter, clientAddress, networkOf } from "./rate-limit.ts";
import { mailConfig, sendSiteMail } from "./site-mail.ts";
import { addonTier, standardPrice } from "./licensing-plans.ts";

const DAY = 24 * 60 * 60 * 1000;

const VALID = {
  email: " ada@example.org ",
  users: "1,200",
  wishes: ["support", "lts"],
  message: "We need answers within a day.\r\nAnd an invoice.",
};

async function tempDir(t) {
  const dir = await mkdtemp(path.join(os.tmpdir(), "bw-signup-test-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}

// ---------------------------------------------------------------------------
// The form's fields
// ---------------------------------------------------------------------------

test("a valid sign-up is cleaned up", () => {
  const parsed = parseSignup(VALID);
  assert.deepEqual(parsed, {
    ok: true,
    signup: {
      email: "ada@example.org",
      users: 1200,
      // In the order the form offers them, not the order sent.
      wishes: ["lts", "support"],
      message: "We need answers within a day.\nAnd an invoice.",
    },
  });
});

test("an email address is all it takes", () => {
  const empty = { ok: true, signup: { email: "ada@example.org", users: null, wishes: [], message: "" } };
  assert.deepEqual(parseSignup({ email: "ada@example.org" }), empty);
  // What the confirmation page sends when nobody opened the optional part.
  assert.deepEqual(parseSignup({ email: "ada@example.org", users: "", wishes: [], message: "" }), empty);
});

test("missing and malformed fields are named", () => {
  assert.deepEqual(parseSignup({}), { ok: false, fields: ["email"] });
  const parsed = parseSignup({ ...VALID, email: "ada@example", users: "many" });
  assert.equal(parsed.ok, false);
  assert.deepEqual([...parsed.fields].sort(), ["email", "users"]);
});

test("a user count has to be a whole number of at least one", () => {
  for (const users of ["0", "-5", "12.5 users", "1e9", "9999999999"]) {
    const parsed = parseSignup({ ...VALID, users });
    assert.deepEqual(parsed, { ok: false, fields: ["users"] }, `users: ${users}`);
  }
  assert.equal(parseSignup({ ...VALID, users: "25 000" }).signup.users, 25000);
});

test("a wish the form does not offer is refused", () => {
  assert.deepEqual(parseSignup({ ...VALID, wishes: ["support", "free-beer"] }), { ok: false, fields: ["wishes"] });
  assert.deepEqual(parseSignup({ ...VALID, wishes: "support" }), { ok: false, fields: ["wishes"] });
});

test("a line break can't be smuggled into the address", () => {
  const parsed = parseSignup({ ...VALID, email: "ada@example.org\r\nBcc: victim@example.org" });
  assert.deepEqual(parsed, { ok: false, fields: ["email"] });
});

test("too long input is refused", () => {
  assert.deepEqual(parseSignup({ ...VALID, message: "x".repeat(3001) }), { ok: false, fields: ["message"] });
  assert.deepEqual(parseSignup({ email: `${"x".repeat(250)}@example.org` }), { ok: false, fields: ["email"] });
});

// ---------------------------------------------------------------------------
// The mails
// ---------------------------------------------------------------------------

test("the confirmation mail carries the link and nothing the sender typed", () => {
  const link = "https://bulwarkmail.org/support/confirm?t=abc&x=<1>";
  const mail = confirmationMail(link);
  assert.ok(mail.text.includes(link));
  assert.ok(mail.html.includes('href="https://bulwarkmail.org/support/confirm?t=abc&#38;x=&#60;1&#62;"'));
  assert.ok(!mail.html.includes("<1>"));
  assert.ok(mail.text.includes(`${CONFIRM_DAYS} days`));
  // The function takes the link only: no message can end up in the mail.
  assert.equal(confirmationMail.length, 1);
});

test("the mail to the project lists what was entered", () => {
  const { signup } = parseSignup(VALID);
  const mail = signupMail(signup);
  assert.equal(mail.subject, "Support sign-up: ada@example.org, 1,200 users");
  assert.ok(mail.text.includes("Email: ada@example.org (confirmed)"));
  assert.ok(mail.text.includes("Users: 1,200"));
  assert.ok(mail.text.includes("Wants: The LTS release line; Support requests with a first answer on the next working day"));
  assert.ok(mail.text.includes("We need answers within a day.\nAnd an invoice."));

  const alone = signupMail({ ...signup, users: null, wishes: [], message: "" });
  assert.equal(alone.subject, "Support sign-up: ada@example.org");
  assert.ok(alone.text.includes("Users: not given"));
  assert.ok(alone.text.includes("Wants: nothing ticked"));
});

// ---------------------------------------------------------------------------
// The two steps on disk
// ---------------------------------------------------------------------------

test("a sign-up waits as pending and is on the list only after it is confirmed", async (t) => {
  const dir = await tempDir(t);
  const { signup } = parseSignup(VALID);
  const now = Date.UTC(2026, 11, 13, 12);

  const id = await addPending(dir, signup, now);
  assert.match(id, /^[A-Za-z0-9_-]{32}$/);
  await assert.rejects(readFile(path.join(dir, "confirmed.jsonl")), { code: "ENOENT" });

  const entry = await getPending(dir, id, now + DAY);
  assert.deepEqual(entry, { created: now, signup });

  await confirmPending(dir, id, entry, now + DAY);
  const rows = (await readFile(path.join(dir, "confirmed.jsonl"), "utf8")).trim().split("\n").map((l) => JSON.parse(l));
  assert.equal(rows.length, 1);
  assert.equal(rows[0].email, "ada@example.org");
  assert.equal(rows[0].users, 1200);
  assert.equal(rows[0].signedUp, "2026-12-13T12:00:00.000Z");
  assert.equal(rows[0].confirmed, "2026-12-14T12:00:00.000Z");

  // The link works once.
  assert.equal(await getPending(dir, id, now + DAY), null);
  assert.deepEqual(await readdir(path.join(dir, "pending")), []);
});

test("a link older than the confirmation period no longer works and its sign-up is deleted", async (t) => {
  const dir = await tempDir(t);
  const { signup } = parseSignup(VALID);
  const now = Date.UTC(2026, 11, 13);
  const id = await addPending(dir, signup, now);

  assert.ok(await getPending(dir, id, now + CONFIRM_DAYS * DAY - 1000));
  assert.equal(await getPending(dir, id, now + CONFIRM_DAYS * DAY + 1000), null);
  assert.deepEqual(await readdir(path.join(dir, "pending")), []);
});

test("an id that is not one never reaches the file system", async (t) => {
  const dir = await tempDir(t);
  const { signup } = parseSignup(VALID);
  const now = Date.now();
  await addPending(dir, signup, now);
  // A file next to the pending folder that a path in the id would reach.
  await writeFile(path.join(dir, "outside.json"), JSON.stringify({ created: now, signup }));
  for (const id of ["../outside", "..\outside", "", "..%2Foutside", "a".repeat(31), "a".repeat(33), undefined, 7, ["../outside"]]) {
    assert.equal(await getPending(dir, id, now), null, `id: ${JSON.stringify(id)}`);
  }
});

test("a sign-up whose confirmation mail failed is taken back", async (t) => {
  const dir = await tempDir(t);
  const { signup } = parseSignup(VALID);
  const now = Date.now();
  const kept = await addPending(dir, signup, now);
  const failed = await addPending(dir, signup, now);
  await removePending(dir, failed);
  assert.equal(await getPending(dir, failed, now), null);
  assert.ok(await getPending(dir, kept, now));
  // An id with a path in it deletes nothing.
  await writeFile(path.join(dir, "outside.json"), "{}");
  await removePending(dir, "../outside");
  assert.equal(await readFile(path.join(dir, "outside.json"), "utf8"), "{}");
});

test("pending sign-ups nobody confirmed are pruned when the next one arrives", async (t) => {
  const dir = await tempDir(t);
  const { signup } = parseSignup(VALID);
  const now = Date.now();
  const old = await addPending(dir, signup, now);
  const stale = new Date(now - (CONFIRM_DAYS + 1) * DAY);
  await utimes(path.join(dir, "pending", `${old}.json`), stale, stale);

  const fresh = await addPending(dir, signup, now);
  assert.deepEqual(await readdir(path.join(dir, "pending")), [`${fresh}.json`]);
  // Pruning a directory that does not exist yet is not an error.
  await prunePending(path.join(dir, "nowhere"), now);
});

// ---------------------------------------------------------------------------
// Limits
// ---------------------------------------------------------------------------

test("the limiter counts per key and for everyone together, within the window", () => {
  const limiter = createLimiter({ windowMs: 1000, perKey: 2, total: 3 });
  assert.equal(limiter.allow("a", 0), true);
  assert.equal(limiter.allow("a", 10), true);
  assert.equal(limiter.allow("a", 20), false);
  assert.equal(limiter.allow("b", 30), true);
  // The cap for everyone is reached, so a new key is refused too.
  assert.equal(limiter.allow("c", 40), false);
  // After the window everything counts from zero.
  assert.equal(limiter.allow("a", 1011), true);
  assert.equal(limiter.allow("c", 1041), true);
});

test("the limiter forgets the keys used longest ago when there are very many", () => {
  const limiter = createLimiter({ windowMs: 1_000_000, perKey: 1 });
  for (let i = 0; i <= 5000; i++) assert.equal(limiter.allow(`k${i}`, i), true);
  assert.equal(limiter.allow("k0", 6000), true);
  assert.equal(limiter.allow("k5000", 6001), false);
});

test("an IPv6 network counts as one address", () => {
  assert.equal(networkOf("2001:db8:1:2::1"), "2001:db8:1:2::/64");
  assert.equal(networkOf("2001:0DB8:1:2:aaaa:bbbb:cccc:dddd"), "2001:db8:1:2::/64");
  assert.equal(networkOf("2001:db8:1:3::1"), "2001:db8:1:3::/64");
  assert.equal(networkOf("2001:db8:1:3::1", 48), "2001:db8:1::/48");
  assert.equal(networkOf("::1"), "0:0:0:0::/64");
  assert.equal(networkOf("::ffff:203.0.113.5", 48), "203.0.113.5");
  assert.equal(networkOf("203.0.113.5"), "203.0.113.5");
  assert.equal(networkOf("unknown"), "unknown");
});

test("the client address is the one nginx set, not one the client sent", () => {
  assert.equal(clientAddress(new Headers({ "x-real-ip": "10.0.0.1", "x-forwarded-for": "10.0.0.2, 203.0.113.9" })), "203.0.113.9");
  assert.equal(clientAddress(new Headers({ "x-real-ip": "203.0.113.9" })), "203.0.113.9");
  assert.equal(clientAddress(new Headers({ "x-forwarded-for": "198.51.100.1, 203.0.113.9" })), "203.0.113.9");
  assert.equal(clientAddress(new Headers()), "unknown");
});

// ---------------------------------------------------------------------------
// Sending
// ---------------------------------------------------------------------------

/** A JMAP server that records what it is asked and creates what it is told to. */
function fakeJmap({ refuse = false } = {}) {
  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    const json = (body) => new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
    if (String(url).endsWith("/.well-known/jmap")) {
      return json({ apiUrl: "/jmap/", primaryAccounts: { "urn:ietf:params:jmap:mail": "acc" } });
    }
    const { methodCalls } = JSON.parse(init.body);
    calls.push({ url: String(url), auth: init.headers.Authorization, methodCalls });
    if (methodCalls[0][0] === "Mailbox/get") {
      return json({
        methodResponses: [
          ["Mailbox/get", { list: [{ id: "inbox", role: "inbox" }, { id: "sent", role: "sent" }] }, "m"],
          ["Identity/get", { list: [{ id: "id-login", email: "mailer@example.org" }, { id: "id-noreply", email: "noreply@example.org" }] }, "i"],
        ],
      });
    }
    return json({
      methodResponses: [
        ["Email/set", refuse ? { notCreated: { e: { type: "invalidProperties" } } } : { created: { e: { id: "m1" } } }, "e"],
        ["EmailSubmission/set", refuse ? { notCreated: { s: {} } } : { created: { s: { id: "s1" } } }, "s"],
      ],
    });
  };
  return { calls, fetchImpl };
}

const CONFIG = { url: "https://mail.example.org", user: "mailer@example.org", password: "secret", from: "noreply@example.org" };

test("without all three settings there is no sending mailbox", () => {
  assert.equal(mailConfig({}), null);
  assert.equal(mailConfig({ SUPPORT_FORM_JMAP_URL: "https://mail.example.org", SUPPORT_FORM_JMAP_USER: "a@example.org" }), null);
  assert.deepEqual(
    mailConfig({ SUPPORT_FORM_JMAP_URL: " https://mail.example.org ", SUPPORT_FORM_JMAP_USER: "a@example.org", SUPPORT_FORM_JMAP_PASSWORD: "p" }),
    { url: "https://mail.example.org", user: "a@example.org", password: "p", from: "a@example.org" },
  );
  assert.equal(
    mailConfig({ SUPPORT_FORM_JMAP_URL: "https://m.example", SUPPORT_FORM_JMAP_USER: "mailer@example.org", SUPPORT_FORM_JMAP_PASSWORD: "p", SUPPORT_FORM_FROM: "noreply@example.org" }).from,
    "noreply@example.org",
  );
});

test("a confirmation mail is sent with both bodies and deleted once handed over", async () => {
  const { calls, fetchImpl } = fakeJmap();
  await sendSiteMail(CONFIG, { to: { email: "ada@example.org" }, ...confirmationMail("https://bulwarkmail.org/support/confirm?t=x"), keepCopy: false }, fetchImpl);

  const [emailSet, submission] = calls[1].methodCalls;
  assert.equal(calls[1].url, "https://mail.example.org/jmap/");
  assert.equal(calls[1].auth, `Basic ${Buffer.from("mailer@example.org:secret").toString("base64")}`);
  const email = emailSet[1].create.e;
  assert.deepEqual(email.to, [{ email: "ada@example.org" }]);
  assert.deepEqual(email.from, [{ name: "Bulwark", email: "noreply@example.org" }]);
  assert.deepEqual(email.mailboxIds, { sent: true });
  assert.equal(email.textBody[0].type, "text/plain");
  assert.equal(email.htmlBody[0].type, "text/html");
  assert.equal(email.replyTo, undefined);
  // Sent as the address asked for, not as the sign-in name.
  assert.equal(submission[1].create.s.identityId, "id-noreply");
  assert.deepEqual(submission[1].onSuccessDestroyEmail, ["#s"]);
});

test("without an identity for the sender address nothing is sent", async () => {
  const { calls, fetchImpl } = fakeJmap();
  await assert.rejects(
    sendSiteMail({ ...CONFIG, from: "ceo@example.org" }, { to: { email: "ada@example.org" }, subject: "s", text: "t", keepCopy: true }, fetchImpl),
    /no identity for ceo@example.org/,
  );
  assert.equal(calls.length, 1, "only the lookup was made");
});

test("the sign-up mail to the project keeps its copy and answers to the person", async () => {
  const { calls, fetchImpl } = fakeJmap();
  const { signup } = parseSignup(VALID);
  await sendSiteMail(
    CONFIG,
    { to: { email: "dev@example.org" }, replyTo: { email: signup.email }, ...signupMail(signup), keepCopy: true },
    fetchImpl,
  );
  const [emailSet, submission] = calls[1].methodCalls;
  assert.deepEqual(emailSet[1].create.e.replyTo, [{ email: "ada@example.org" }]);
  assert.equal(emailSet[1].create.e.htmlBody, undefined);
  assert.equal("onSuccessDestroyEmail" in submission[1], false);
});

test("a mail the server refuses is an error, not a silent success", async () => {
  const { fetchImpl } = fakeJmap({ refuse: true });
  await assert.rejects(
    sendSiteMail(CONFIG, { to: { email: "ada@example.org" }, subject: "s", text: "t", keepCopy: true }, fetchImpl),
    /refused the message/,
  );
});

// ---------------------------------------------------------------------------
// Planned prices
// ---------------------------------------------------------------------------

test("the Standard price is graduated and never below the minimum size", () => {
  assert.equal(standardPrice(300).total, 360);
  assert.equal(standardPrice(1000).total, 780);
  // Twelve users are priced as the smallest licence.
  assert.deepEqual({ users: standardPrice(12).users, total: standardPrice(12).total }, { users: 100, total: 180 });
  assert.equal(standardPrice(100_001), null);
  assert.equal(addonTier(100).price, 360);
  assert.equal(addonTier(101).price, 900);
  assert.equal(addonTier(5000).requests, null);
});
