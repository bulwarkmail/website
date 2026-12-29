// The webmail repo's star count for the GitHub button in the nav.
// Fetched at most once an hour, like the releases on /changelog.

import { githubHeaders } from "./github-headers.ts";

const API = "https://api.github.com/repos/bulwarkmail/webmail";

/** The star count, or null when GitHub can't be reached. */
export async function fetchStars(): Promise<number | null> {
  try {
    const res = await fetch(API, {
      headers: githubHeaders(),
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { stargazers_count?: unknown };
    return typeof data.stargazers_count === "number" ? data.stargazers_count : null;
  } catch {
    return null;
  }
}

/** 950 → "950", 1592 → "1.6k", 12400 → "12.4k", the way GitHub shortens them. */
export function formatStars(count: number): string {
  if (count < 1000) return String(count);
  const k = Math.round(count / 100) / 10;
  return `${k % 1 === 0 ? k.toFixed(0) : k.toFixed(1)}k`;
}
