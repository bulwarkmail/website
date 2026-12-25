import { NextResponse, type NextRequest } from "next/server";
import { route } from "@/lib/routing";

// Sends each request where lib/routing.ts says. A docs page isn't rewritten
// here: behind nginx with HOSTNAME=127.0.0.1 the standalone server saw a
// rewrite target as another origin (the proxy's URL says localhost) and tried
// to fetch it over HTTPS, which answered 500. So the request only gets a mark,
// and a rewrite in next.config.ts that requires the mark does the rest.

const SERVE_HEADER = "x-bulwark-serve";

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const found = route({
    host: request.headers.get("host") ?? "",
    path: pathname,
    query: search,
    accept: request.headers.get("accept"),
  });

  if (found && "redirect" in found) {
    // Permanent, but a browser asks again after a day, so a move that has to be
    // taken back isn't stuck in it.
    return NextResponse.redirect(found.redirect, { status: 308, headers: { "Cache-Control": "public, max-age=86400" } });
  }

  const headers = new Headers(request.headers);
  // Only the proxy decides; a client can't set the mark itself.
  headers.delete(SERVE_HEADER);
  if (found) headers.set(SERVE_HEADER, found.serve);
  return NextResponse.next({ request: { headers } });
}

// Everything but the built files, which are the same on both hosts.
export const config = {
  matcher: ["/((?!_next/|_img/).*)"],
};
