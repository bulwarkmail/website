// =============================================================================
// The sign-up for the support plans on /support. The form and the API routes
// share the fields and their limits from here.
//
// The form asks for an email address and nothing else. The address is stored
// as pending and a mail with a link goes to it. Only when that link is
// confirmed does the sign-up reach the project and the list
// (lib/support-signup-store.ts). The page behind the link also takes the
// optional answers: number of users, wishes and a message.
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

export type SignupField = "email" | "users" | "wishes" | "message";

export type Signup = {
  email: string;
  /** Null when the person didn't say. */
  users: number | null;
  wishes: string[];
  message: string;
};

export const SIGNUP_LIMITS = {
  email: 254,
  message: 3000,
} as const;

export const MAX_SIGNUP_USERS = 100_000_000;

/** One line of text: control characters and line breaks become spaces. */
function line(value: unknown): string {
  return typeof value === "string" ? value.replace(/[\u0000-\u001f\u007f]+/g, " ").trim() : "";
}

/**
 * Cleans an address with its optional answers. Returns the sign-up, or the
 * fields that are missing, too long or not one of the offered choices.
 */
export function parseSignup(input: unknown): { ok: true; signup: Signup } | { ok: false; fields: SignupField[] } {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const bad = new Set<SignupField>();

  const email = line(raw.email);
  const message = typeof raw.message === "string" ? raw.message.replace(/\r\n?/g, "\n").trim() : "";

  if (message.length > SIGNUP_LIMITS.message) bad.add("message");
  if (email.length > SIGNUP_LIMITS.email || !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(email)) bad.add("email");

  // "1,200" and "1 200" are numbers people type; anything else has to be digits.
  const typed = typeof raw.users === "number" ? String(raw.users) : line(raw.users);
  const digits = typed.replace(/[\s,.'’]/g, "");
  const users = typed === "" ? null : /^\d{1,9}$/.test(digits) ? Number(digits) : 0;
  if (users !== null && (users < 1 || users > MAX_SIGNUP_USERS)) bad.add("users");

  const known: readonly string[] = SIGNUP_WISHES.map((w) => w.value);
  const given = Array.isArray(raw.wishes) ? raw.wishes : raw.wishes === undefined ? [] : null;
  if (!given || given.some((w) => typeof w !== "string" || !known.includes(w))) bad.add("wishes");
  // In the order they are offered, each once.
  const wishes = known.filter((value) => given?.includes(value));

  if (bad.size) return { ok: false, fields: [...bad] };
  return { ok: true, signup: { email, users, wishes, message } };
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
    "Someone entered this address on bulwarkmail.org to get a reminder when the support plans for Bulwark go on sale. If that was you, confirm it. The reminder is free and you don't have to buy anything.";
  const outro = `The link works for ${CONFIRM_DAYS} days. If it wasn't you, ignore this mail. Without the confirmation the address is deleted and we won't write again.`;
  const href = escapeHtml(link);
  return {
    subject: "Confirm your reminder for the Bulwark support plans",
    text: ["Hello,", intro, link, outro, "Bulwark\nhttps://bulwarkmail.org"].join("\n\n") + "\n",
    html: [
      '<div style="margin:0;padding:32px 16px;background:#ffffff;color:#18181b;font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Helvetica,Arial,sans-serif;font-size:16px;line-height:1.55">',
      '<div style="max-width:520px;margin:0 auto">',
      '<p style="margin:0 0 28px;font-size:18px;font-weight:600">Bulwark</p>',
      `<p style="margin:0 0 24px">${escapeHtml(intro)}</p>`,
      `<p style="margin:0 0 24px"><a href="${href}" style="display:inline-block;padding:11px 20px;background:#db2d54;color:#ffffff;font-weight:500;text-decoration:none">Confirm my address</a></p>`,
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
  const users = signup.users === null ? "" : `, ${count(signup.users)} ${signup.users === 1 ? "user" : "users"}`;
  return {
    subject: `Support sign-up: ${signup.email}${users}`,
    text: [
      `Email: ${signup.email} (confirmed)`,
      `Users: ${signup.users === null ? "not given" : count(signup.users)}`,
      `Wants: ${wishes.length ? wishes.join("; ") : "nothing ticked"}`,
      "",
      signup.message || "(no message)",
      "",
      "-- ",
      "Sent from the sign-up on bulwarkmail.org/support.",
    ].join("\n"),
  };
}
