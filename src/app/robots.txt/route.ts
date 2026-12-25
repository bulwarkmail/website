import { robotsTxt, TEXT_HEADERS } from "@/lib/agent-docs";
import { SITE_URL } from "@/lib/site";

// A route instead of robots.ts, because Next's robots format has no field for
// Content-Signal. The docs host has its own (app/docs-files/robots.txt).
export const dynamic = "force-static";

export function GET() {
  return new Response(robotsTxt(SITE_URL, ["/api/", "/support/confirm"]), { headers: TEXT_HEADERS });
}
