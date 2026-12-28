import { NextRequest, NextResponse } from "next/server";
import { clientAddress, createLimiter, networkOf } from "@/lib/rate-limit";
import { SITE_URL } from "@/lib/site";
import { mailConfig, sendSiteMail } from "@/lib/site-mail";
import { confirmationMail, parseSignup } from "@/lib/support-signup";
import { addPending, removePending, signupDir } from "@/lib/support-signup-store";

// Takes the sign-up form on /support: stores the sign-up as pending and mails
// the confirmation link to the address. Answers: 200 mail sent, 400 with the
// fields that are wrong, 429 too many requests, 503 when no sending mailbox
// or no storage directory is configured, 502 when the mail server refused.

const HOUR = 60 * 60 * 1000;
const byNetwork = createLimiter({ windowMs: HOUR, perKey: 5 });
// Several networks of one provider's customer.
const byBlock = createLimiter({ windowMs: HOUR, perKey: 10 });
// One address gets few confirmation mails, whoever asks for them.
const byRecipient = createLimiter({ windowMs: 24 * HOUR, perKey: 3 });
// All mails together. Asked last, so a request refused before doesn't use it up.
const everyone = createLimiter({ windowMs: HOUR, perKey: 100 });

/** Where the confirmation link points: this site, or the beta under its own address. */
function origin(): string {
  return (process.env.SUPPORT_SIGNUP_ORIGIN?.trim() || SITE_URL).replace(/\/+$/, "");
}

export async function POST(request: NextRequest) {
  let input: unknown;
  try {
    const text = await request.text();
    if (text.length > 20_000) return NextResponse.json({ error: "invalid", fields: [] }, { status: 400 });
    input = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: "invalid", fields: [] }, { status: 400 });
  }

  // The form hides this field from people; only scripts fill it in. They get
  // the same answer as a stored sign-up.
  if (typeof (input as { website?: unknown })?.website === "string" && (input as { website: string }).website) {
    return NextResponse.json({ ok: true });
  }

  // The address and nothing else: the optional answers come with the confirmation.
  const parsed = parseSignup({ email: (input as { email?: unknown } | null)?.email });
  if (!parsed.ok) return NextResponse.json({ error: "invalid", fields: parsed.fields }, { status: 400 });

  const config = mailConfig();
  const dir = signupDir();
  if (!config || !dir) return NextResponse.json({ error: "unavailable" }, { status: 503 });

  const now = Date.now();
  const address = clientAddress(request.headers);
  if (
    !byNetwork.allow(networkOf(address), now) ||
    !byBlock.allow(networkOf(address, 48), now) ||
    !byRecipient.allow(parsed.signup.email.toLowerCase(), now)
  ) {
    return NextResponse.json({ error: "rate-limited" }, { status: 429 });
  }
  if (!everyone.allow("all", now)) {
    console.warn("[support-signup] the limit for everyone together is reached, the form is closed for up to an hour");
    return NextResponse.json({ error: "rate-limited" }, { status: 429 });
  }

  let id: string | null = null;
  try {
    id = await addPending(dir, parsed.signup, now);
    const mail = confirmationMail(`${origin()}/support/confirm?t=${id}`);
    await sendSiteMail(config, { to: { email: parsed.signup.email }, ...mail, keepCopy: false });
  } catch (error) {
    console.error("[support-signup] confirmation not sent:", error instanceof Error ? error.message : error);
    // Nobody got the link, so the sign-up can't be confirmed: don't keep it.
    if (id) await removePending(dir, id).catch(() => {});
    return NextResponse.json({ error: "failed" }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
