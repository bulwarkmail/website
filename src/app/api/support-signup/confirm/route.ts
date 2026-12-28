import { NextRequest, NextResponse } from "next/server";
import { clientAddress, createLimiter, networkOf } from "@/lib/rate-limit";
import { CONTACT_EMAIL } from "@/lib/site";
import { mailConfig, sendSiteMail } from "@/lib/site-mail";
import { parseSignup, signupMail } from "@/lib/support-signup";
import { confirmPending, getPending, signupDir } from "@/lib/support-signup-store";

// The button on /support/confirm. It takes the optional answers, mails the
// sign-up to the project, puts it on the list and ends the link. Answers: 200
// confirmed, 400 with the fields that are wrong, 404 when the link is unknown,
// used or too old, 429 too many tries, 503 when nothing is configured, 502
// when the mail server refused (the link keeps working after 400 and 502).

const byNetwork = createLimiter({ windowMs: 60 * 60 * 1000, perKey: 30 });
// Two clicks on the same link are one confirmation.
const inFlight = new Set<string>();

export async function POST(request: NextRequest) {
  let id: unknown;
  let answers: { users?: unknown; wishes?: unknown; message?: unknown };
  try {
    const text = await request.text();
    if (text.length > 20_000) return NextResponse.json({ error: "invalid", fields: ["message"] }, { status: 400 });
    const body = JSON.parse(text) as { id?: unknown; answers?: unknown } | null;
    id = body?.id;
    answers = body?.answers && typeof body.answers === "object" ? body.answers : {};
  } catch {
    return NextResponse.json({ error: "invalid", fields: [] }, { status: 400 });
  }

  const config = mailConfig();
  const dir = signupDir();
  if (!config || !dir) return NextResponse.json({ error: "unavailable" }, { status: 503 });

  const now = Date.now();
  if (!byNetwork.allow(networkOf(clientAddress(request.headers)), now)) {
    return NextResponse.json({ error: "rate-limited" }, { status: 429 });
  }

  const entry = await getPending(dir, id, now);
  if (!entry || typeof id !== "string") return NextResponse.json({ error: "gone" }, { status: 404 });
  if (inFlight.has(id)) return NextResponse.json({ ok: true });

  // The address is the confirmed one, whatever the request says.
  const parsed = parseSignup({
    email: entry.signup.email,
    users: answers.users,
    wishes: answers.wishes,
    message: answers.message,
  });
  if (!parsed.ok) return NextResponse.json({ error: "invalid", fields: parsed.fields }, { status: 400 });

  inFlight.add(id);
  try {
    const { signup } = parsed;
    await sendSiteMail(config, {
      to: { email: process.env.SUPPORT_FORM_TO?.trim() || CONTACT_EMAIL },
      replyTo: { email: signup.email },
      ...signupMail(signup),
      keepCopy: true,
    });
    await confirmPending(dir, id, { created: entry.created, signup }, now);
  } catch (error) {
    console.error("[support-signup] not confirmed:", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "failed" }, { status: 502 });
  } finally {
    inFlight.delete(id);
  }
  return NextResponse.json({ ok: true });
}
