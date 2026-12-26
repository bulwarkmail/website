import { mcpHandler } from "@/lib/mcp";
import { clientAddress, createLimiter, networkOf } from "@/lib/rate-limit";
import { siteUrl } from "@/lib/site";

// The MCP server for the docs (lib/mcp.ts), over streamable HTTP without
// sessions. Every answer is a single JSON body, so nginx needs nothing special.
export const dynamic = "force-dynamic";

/** The page that says how to connect. A person who opens /mcp lands there. */
const ABOUT = siteUrl("/docs/guides/ai-tools");

// Claude and ChatGPT connect from their own servers, so many people share one
// address there. One question takes about five requests.
const limiter = createLimiter({ windowMs: 60_000, perKey: 180, total: 900 });

// Open to every origin: the server is public, takes no cookies and holds
// nothing a page couldn't read from the docs anyway.
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "*",
  "Access-Control-Max-Age": "86400",
};

function error(status: number, message: string, headers: Record<string, string> = {}) {
  return Response.json({ jsonrpc: "2.0", error: { code: -32000, message }, id: null }, { status, headers: { ...CORS, ...headers } });
}

export async function POST(request: Request) {
  if (!limiter.allow(networkOf(clientAddress(request.headers)), Date.now())) {
    return error(429, "Too many requests. Try again in a minute.", { "Retry-After": "60" });
  }
  const response = await mcpHandler.fetch(request);
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(CORS)) headers.set(name, value);
  headers.set("Cache-Control", "no-store");
  return new Response(response.body, { status: response.status, headers });
}

export function GET(request: Request) {
  if (request.headers.get("accept")?.includes("text/html")) {
    return new Response(null, { status: 307, headers: { Location: ABOUT } });
  }
  return error(405, `This MCP server answers POST requests. How to connect: ${ABOUT}`, { Allow: "POST" });
}

export function DELETE() {
  return error(405, "This MCP server keeps no sessions.", { Allow: "POST" });
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}
