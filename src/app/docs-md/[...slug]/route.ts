import { docPageMarkdown, MARKDOWN_HEADERS, sectionMarkdown } from "@/lib/agent-docs";
import { getAllDocs, getDocSections } from "@/lib/docs";
import { siteUrl } from "@/lib/site";

// The markdown copy of a docs page or section. Nobody links here: lib/routing.ts
// sends /<slug>.md on the docs host, and /<slug> asked for as text/markdown, to it.
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return [
    ...getDocSections().map((s) => ({ slug: [s.slug] })),
    ...getAllDocs().map((doc) => ({ slug: doc.slug.split("/") })),
  ];
}

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string[] }> }) {
  const slug = (await params).slug.join("/");
  const section = getDocSections().find((s) => s.slug === slug);
  const body = section ? sectionMarkdown(section) : docPageMarkdown(slug);
  if (body === null) return new Response("Not found\n", { status: 404 });

  return new Response(body, {
    headers: {
      ...MARKDOWN_HEADERS,
      // The HTML page is the one to index; this is a copy of it.
      Link: `<${siteUrl(`/docs/${slug}`)}>; rel="canonical"`,
      // The address answers with HTML or markdown depending on Accept.
      Vary: "Accept",
    },
  });
}
