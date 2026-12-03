import { NextRequest, NextResponse } from "next/server";
import { parseSupportRequest, sendSupportRequest, supportMailConfig } from "@/lib/support-request";

// Takes the support request form on /organisations and mails it to the
// project. Answers: 200 sent, 400 with the fields that are wrong, 429 too
// many requests, 503 when no sending mailbox is configured, 502 when the mail
// server refused.

const HOUR = 60 * 60 * 1000;
const PER_ADDRESS = 5;
// A cap for everyone together, so changing addresses can't flood the mailbox.
const PER_HOUR = 40;

const byAddress = new Map<string, number[]>();
let all: number[] = [];

function allowed(address: string, now: number): boolean {
  all = all.filter((t) => now - t < HOUR);
  const own = (byAddress.get(address) ?? []).filter((t) => now - t < HOUR);
  if (all.length >= PER_HOUR || own.length >= PER_ADDRESS) {
    byAddress.set(address, own);
    return false;
  }
  own.push(now);
  all.push(now);
  byAddress.set(address, own);
  if (byAddress.size > 5000) {
    for (const [key, times] of byAddress) {
      if (!times.some((t) => now - t < HOUR)) byAddress.delete(key);
    }
  }
  return true;
}

/** The address nginx saw. Earlier entries of X-Forwarded-For come from the client. */
function clientAddress(request: NextRequest): string {
  const real = request.headers.get("x-real-ip")?.trim();
  if (real) return real;
  return request.headers.get("x-forwarded-for")?.split(",").pop()?.trim() || "unknown";
}

export async function POST(request: NextRequest) {
  let input: unknown;
  try {
    const text = await request.text();
    if (text.length > 20_000) return NextResponse.json({ error: "invalid", fields: ["message"] }, { status: 400 });
    input = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: "invalid", fields: [] }, { status: 400 });
  }

  // The form hides this field from people; only scripts fill it in. They get
  // the same answer as a sent request.
  if (typeof (input as { website?: unknown })?.website === "string" && (input as { website: string }).website) {
    return NextResponse.json({ ok: true });
  }

  const parsed = parseSupportRequest(input);
  if (!parsed.ok) return NextResponse.json({ error: "invalid", fields: parsed.fields }, { status: 400 });

  const config = supportMailConfig();
  if (!config) return NextResponse.json({ error: "unavailable" }, { status: 503 });

  if (!allowed(clientAddress(request), Date.now())) {
    return NextResponse.json({ error: "rate-limited" }, { status: 429 });
  }

  try {
    await sendSupportRequest(config, parsed.request);
  } catch (error) {
    console.error("[support-request] not sent:", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "failed" }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
