/**
 * Headers for a request to GitHub's API. Without a login GitHub answers 60
 * requests an hour per address, which a build on a shared runner often finds
 * used up. GITHUB_TOKEN is only set there (beta.yml, production.yml).
 */
export function githubHeaders(): Record<string, string> {
  const token = process.env.GITHUB_TOKEN;
  return { Accept: "application/vnd.github+json", ...(token ? { Authorization: `Bearer ${token}` } : {}) };
}
