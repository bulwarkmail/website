import { NextRequest, NextResponse } from "next/server";
import { latestReleaseFile } from "@/lib/release-files";
import { SITE_URL } from "@/lib/site";

export async function GET(request: NextRequest) {
  const ua = request.headers.get("user-agent")?.toLowerCase() ?? "";

  // Detect CLI tools (curl, wget, httpie, fetch, etc.). PowerShell is left
  // out: setup.sh is a bash script, so PowerShell users get the docs instead.
  const isCLI =
    ua.startsWith("curl/") ||
    ua.startsWith("wget/") ||
    ua.startsWith("httpie/") ||
    ua.includes("python-requests") ||
    ua === "";

  if (isCLI) return latestReleaseFile("setup.sh");

  // Browser visitors get the install page
  return NextResponse.redirect(`${SITE_URL}/download`);
}
