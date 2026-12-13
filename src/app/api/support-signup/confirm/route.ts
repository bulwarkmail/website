import { NextRequest, NextResponse } from "next/server";
import { clientAddress, createLimiter } from "@/lib/rate-limit";
import { CONTACT_EMAIL } from "@/lib/site";
import { mailConfig, sendSiteMail } from "@/lib/site-mail";
import { signupMail } from "@/lib/support-signup";
import { confirmPending, getPending, signupDir } from "@/lib/support-signup-store";

// The button on /support/confirm. It mails the sign-up to the project, puts
// it on the list and ends the link. Answers: 200 confirmed, 404 when the link
// is unknown, used or too old, 429 too many tries, 503 when nothing is
// configured, 502 when the mail server refused (the link keeps working).

const byNetwork = createLimiter({ windowMs: 60 * 60 * 1000, perKey: 30 });
// Two clicks on the same link are one confirmation.
const inFlight = new Set<string>();

export async function POST(request: NextRequest) {
  let id: unknown;
  try {
    id = ((await request.json()) as { id?: unknown })?.id;
  } catch {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  const config = mailConfig();
  const dir = signupDir();
  if (!config || !dir) return NextResponse.json({ error: "unavailable" }, { status: 503 });

  const now = Date.now();
  if (!byNetwork.allow(clientAddress(request.headers), now)) {
    return NextResponse.json({ error: "rate-limited" }, { status: 429 });
  }

  const entry = await getPending(dir, id, now);
  if (!entry || typeof id !== "string") return NextResponse.json({ error: "gone" }, { status: 404 });
  if (inFlight.has(id)) return NextResponse.json({ ok: true });

  inFlight.add(id);
  try {
    const { signup } = entry;
    await sendSiteMail(config, {
      to: { email: process.env.SUPPORT_FORM_TO?.trim() || CONTACT_EMAIL },
      replyTo: { name: signup.name, email: signup.email },
      ...signupMail(signup),
      keepCopy: true,
    });
    await confirmPending(dir, id, entry, now);
  } catch (error) {
    console.error("[support-signup] not confirmed:", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "failed" }, { status: 502 });
  } finally {
    inFlight.delete(id);
  }
  return NextResponse.json({ ok: true });
}
