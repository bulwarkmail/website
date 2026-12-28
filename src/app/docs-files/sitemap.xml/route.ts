import { getAllDocs, getDocSections } from "@/lib/docs";
import { docUpdated } from "@/lib/doc-dates";
import { siteUrl } from "@/lib/site";

// sitemap.xml of the docs host; lib/routing.ts sends it here. A date only
// where git knows when the page changed (lib/doc-dates.ts): the build date
// would mark every page as changed on each deploy.
export const dynamic = "force-static";

export function GET() {
  const pages = [
    { url: siteUrl("/docs/") },
    ...getDocSections().map((s) => ({ url: siteUrl(`/docs/${s.slug}`) })),
    ...getAllDocs().map((d) => ({ url: siteUrl(`/docs/${d.slug}`), updated: docUpdated(d.slug) })),
  ];
  const entries = pages.map(
    (p) => `<url><loc>${p.url}</loc>${"updated" in p && p.updated ? `<lastmod>${p.updated}</lastmod>` : ""}</url>`,
  );
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join("\n")}\n</urlset>\n`,
    { headers: { "Content-Type": "application/xml; charset=utf-8" } },
  );
}
