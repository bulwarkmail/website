import { searchDocs } from "@/lib/docs";
import { clientAddress, createLimiter, networkOf } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/** The search asks once typing pauses, so a person stays far below this. */
const limiter = createLimiter({ windowMs: 60_000, perKey: 120, total: 1200 });
const LONGEST_QUERY = 200;

export function GET(request: Request) {
  if (!limiter.allow(networkOf(clientAddress(request.headers)), Date.now())) {
    return Response.json({ error: "Too many searches. Try again in a minute." }, { status: 429, headers: { "Retry-After": "60" } });
  }
  const query = new URL(request.url).searchParams.get("q") ?? "";
  return Response.json(searchDocs(query.slice(0, LONGEST_QUERY)));
}
