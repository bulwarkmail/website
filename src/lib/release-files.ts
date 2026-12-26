import { fetchReleases } from "./releases.ts";

// Files of the webmail repository that this site hands out under its own
// address. They come from the latest release, the state that was tested and
// published, not from the main branch.

const RAW = "https://raw.githubusercontent.com/bulwarkmail/webmail";

/** The address of a file at a release's tag, or null for a tag that can't be one. */
export function releaseFileUrl(tag: string, file: string): string | null {
  return /^v?\d[A-Za-z0-9._-]*$/.test(tag) && !tag.includes("..") ? `${RAW}/${tag}/${file}` : null;
}

/** The file from the latest release, or a 502 while GitHub can't be reached. X-Bulwark-Release says which release it is. */
export async function latestReleaseFile(file: string): Promise<Response> {
  const [latest] = await fetchReleases();
  const url = latest ? releaseFileUrl(latest.tag, file) : null;
  const upstream = url ? await fetch(url, { cache: "no-store" }).catch(() => null) : null;
  if (!upstream?.ok) return new Response(`Could not fetch ${file} from GitHub. Try again in a few minutes.\n`, { status: 502 });
  return new Response(upstream.body, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-cache", "X-Bulwark-Release": latest.tag },
  });
}
