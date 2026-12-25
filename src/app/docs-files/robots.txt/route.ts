import { robotsTxt, TEXT_HEADERS } from "@/lib/agent-docs";
import { DOCS_URL } from "@/lib/site";

// robots.txt of the docs host; lib/routing.ts sends it here.
export const dynamic = "force-static";

export function GET() {
  return new Response(robotsTxt(DOCS_URL, ["/api/"]), { headers: TEXT_HEADERS });
}
