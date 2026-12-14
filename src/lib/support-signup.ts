// =============================================================================
// The sign-up for the support plans on /support. The form and the API routes
// share the fields and their limits from here.
//
// A sign-up takes two steps. The form's answer is stored as pending and a
// mail with a link goes to the address. Only when that link is confirmed does
// the sign-up reach the project and the list (lib/support-signup-store.ts).
// A sign-up nobody confirms is deleted after CONFIRM_DAYS days.
// =============================================================================

export const CONFIRM_DAYS = 7;

/** What people can tick. `value` is what is stored; never change one that is in use. */
export const SIGNUP_WISHES = [
  { value: "security-notices", label: "Early security notices" },
  { value: "lts", label: "The LTS release line" },
  { value: "support", label: "Support requests with a first answer on the next working day" },
  { value: "purchase-order", label: "Buying with a purchase order" },
  { value: "hosting", label: "Terms for hosters and email providers" },
] as const;

export type SignupField = "name" | "email" | "organisation" | "users" | "wishes" | "message";

export type Signup = {
  name: string;
  email: string;
  /** Empty for a private person. */
  organisation: string;
  users: number;
  wishes: string[];
  message: string;
};

export const SIGNUP_LIMITS = {
  name: 120,
  email: 254,
  organisation: 160,
  message: 3000,
} as const;

export const MAX_SIGNUP_USERS = 100_000_000;

/** One line of text: control characters and line breaks become spaces. */
function line(value: unknown): string {
  return typeof value === "string" ? value.replace(/[\u0000-\u001f\u007f]+/g, " ").trim() : "";
}

/**
 * Cleans what the form sent. Returns the sign-up, or the fields that are
 * missing, too long or not one of the offered choices.
 */
export function parseSignup(input: unknown): { ok: true; signup: Signup } | { ok: false; fields: SignupField[] } {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const bad = new Set<SignupField>();

  const name = line(raw.name);
  const email = line(raw.email);
  const organisation = line(raw.organisation);
  const message = typeof raw.message === "string" ? raw.message.replace(/\r\n?/g, "\n").trim() : "";

  if (!name || name.length > SIGNUP_LIMITS.name) bad.add("name");
  if (organisation.length > SIGNUP_LIMITS.organisation) bad.add("organisation");
  if (message.length > SIGNUP_LIMITS.message) bad.add("message");
  if (email.length > SIGNUP_LIMITS.email || !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(email)) bad.add("email");

  // "1,200" and "1 200" are numbers people type; anything else has to be digits.
  const digits = (typeof raw.users === "number" ? String(raw.users) : line(raw.users)).replace(/[\s,.'’]/g, "");
  const users = /^\d{1,9}$/.test(digits) ? Number(digits) : 0;
  if (users < 1 || users > MAX_SIGNUP_USERS) bad.add("users");

  const known: readonly string[] = SIGNUP_WISHES.map((w) => w.value);
  const given = Array.isArray(raw.wishes) ? raw.wishes : raw.wishes === undefined ? [] : null;
  if (!given || given.some((w) => typeof w !== "string" || !known.includes(w))) bad.add("wishes");
  // In the order they are offered, each once.
  const wishes = known.filter((value) => given?.includes(value));

  if (bad.size) return { ok: false, fields: [...bad] };
  return { ok: true, signup: { name, email, organisation, users, wishes, message } };
}

const count = (n: number) => n.toLocaleString("en-US");

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

/**
 * The mail with the confirmation link. It carries nothing the form's sender
 * typed, so the form can't be used to send someone a message.
 */
export function confirmationMail(link: string): { subject: string; text: string; html: string } {
  const intro =
    "Someone entered this address on bulwarkmail.org to hear when the support plans for Bulwark go on sale. If that was you, confirm it:";
  const outro = `The link works for ${CONFIRM_DAYS} days. If it wasn't you, ignore this mail. Without the confirmation the sign-up is deleted and we won't write again.`;
  const href = escapeHtml(link);
  return {
    subject: "Confirm your sign-up for the Bulwark support plans",
    text: ["Hello,", intro, link, outro, "Bulwark\nhttps://bulwarkmail.org"].join("\n\n") + "\n",
    html: [
      '<div style="margin:0;padding:32px 16px;background:#ffffff;color:#18181b;font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Helvetica,Arial,sans-serif;font-size:16px;line-height:1.55">',
      '<div style="max-width:520px;margin:0 auto">',
      '<p style="margin:0 0 28px;font-size:18px;font-weight:600">Bulwark</p>',
      `<p style="margin:0 0 24px">${escapeHtml(intro)}</p>`,
      `<p style="margin:0 0 24px"><a href="${href}" style="display:inline-block;padding:11px 20px;background:#db2d54;color:#ffffff;font-weight:500;text-decoration:none">Confirm the sign-up</a></p>`,
      `<p style="margin:0 0 24px;font-size:14px;color:#56565d">${escapeHtml(outro)}</p>`,
      `<p style="margin:0;font-size:14px;color:#56565d">If the button doesn't work, open this address:<br><a href="${href}" style="color:#56565d;word-break:break-all">${href}</a></p>`,
      "</div>",
      "</div>",
    ].join("\n"),
  };
}

/** The mail that tells the project about a confirmed sign-up. */
export function signupMail(signup: Signup): { subject: string; text: string } {
  const wishes = signup.wishes.map((value) => SIGNUP_WISHES.find((w) => w.value === value)?.label ?? value);
  const users = `${count(signup.users)} ${signup.users === 1 ? "user" : "users"}`;
  return {
    subject: `Support sign-up: ${signup.organisation || signup.name}, ${users}`,
    text: [
      `Name: ${signup.name}`,
      `Email: ${signup.email} (confirmed)`,
      `Organisation: ${signup.organisation || "not given"}`,
      `Users: ${count(signup.users)}`,
      `Wants: ${wishes.length ? wishes.join("; ") : "nothing ticked"}`,
      "",
      signup.message || "(no message)",
      "",
      "-- ",
      "Sent from the sign-up on bulwarkmail.org/support.",
    ].join("\n"),
  };
}
