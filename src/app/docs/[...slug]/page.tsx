import { notFound } from "next/navigation";
import Link from "@/components/site-link";
import { getDocBySlug, getAllDocs, getDocSections, questionsOf, type DocSection } from "@/lib/docs";
import { CopyPage } from "@/components/docs/copy-page";
import { MovedHeading } from "@/components/docs/moved-heading";
import { DocsBody } from "@/components/docs/docs-body";
import { OnThisPage, OnThisPageRow } from "@/components/docs/on-this-page";
import { Pencil } from "@/components/icons";
import { JsonLd } from "@/components/json-ld";
import { ICON } from "@/lib/icon";
import { movedHeadingsOf } from "@/lib/docs-moves";
import { pageMetadata } from "@/lib/og";
import { docsPageData } from "@/lib/structured-data";
import { docUpdated, formatDocDate } from "@/lib/doc-dates";
import type { Metadata } from "next";

const GITHUB_EDIT_URL = "https://github.com/bulwarkmail/website/edit/main/docs";

interface PageProps {
  params: Promise<{ slug: string[] }>;
}

export async function generateStaticParams() {
  const docs = getAllDocs();
  const sections = getDocSections();
  return [
    ...sections.map((s) => ({ slug: [s.slug] })),
    ...docs.map((doc) => ({ slug: doc.slug.split("/") })),
  ];
}

/** /docs/<section>: the section's pages in sidebar order. */
function findSection(slug: string[]) {
  return slug.length === 1 ? getDocSections().find((s) => s.slug === slug[0]) : undefined;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const slugStr = slug.join("/");
  const section = findSection(slug);
  if (section) {
    return pageMetadata({
      title: `${section.label} - Bulwark Webmail Docs`,
      description: section.intro,
      path: `/docs/${section.slug}`,
      markdown: `/docs/${section.slug}.md`,
    });
  }
  const doc = await getDocBySlug(slugStr);
  if (!doc) return {};
  return pageMetadata({
    title: `${doc.title} - Bulwark Webmail Docs`,
    description: describe(doc),
    path: `/docs/${slugStr}`,
    type: "article",
    markdown: `/docs/${slugStr}.md`,
  });
}

function describe(doc: { title: string; description: string }) {
  return doc.description || `${doc.title} - Bulwark webmail documentation for Stalwart Mail Server.`;
}

export default async function DocPage({ params }: PageProps) {
  const { slug } = await params;
  const slugStr = slug.join("/");
  const section = findSection(slug);
  if (section) return <SectionPage section={section} />;

  const doc = await getDocBySlug(slugStr);

  if (!doc) notFound();

  // Previous and next follow the page list and stop at the ends of the group.
  const group = getDocSections().find((s) => s.slug === doc.section);
  const siblings = group?.items ?? [];
  const at = siblings.findIndex((i) => i.slug === slugStr);
  const prev = siblings[at - 1];
  const next = siblings[at + 1];
  const groupLabel = group?.label ?? "";
  const parent = siblings.find((i) => i.slug === doc.parent);

  // The title goes above the row with the headings, which goes above the text.
  const titleEnd = doc.html.indexOf("</h1>") + "</h1>".length;
  const showHeadings = doc.headings.length > 1;

  const updated = docUpdated(slugStr);
  const structuredData = docsPageData({
    title: doc.title,
    description: describe(doc),
    path: `/docs/${slugStr}`,
    updated,
    questions: doc.faq ? questionsOf(doc.content) : [],
    crumbs: [
      { name: "Docs", path: "/docs" },
      { name: groupLabel, path: `/docs/${doc.section}` },
      ...(parent ? [{ name: parent.title, path: `/docs/${parent.slug}` }] : []),
    ],
  });

  return (
    <div className="bw-docs-page">
    <article className="bw-docs-article">
      <JsonLd data={structuredData} />
      <MovedHeading moved={movedHeadingsOf(slugStr)} />
      <div className="bw-crumb">
        <span>
          <Link docs href="/docs">
            Docs
          </Link>{" "}
          /{" "}
          <Link docs href={`/docs/${doc.section}`}>
            {groupLabel}
          </Link>
          {parent ? (
            <>
              {" / "}
              <Link docs href={`/docs/${parent.slug}`}>
                {parent.title}
              </Link>
            </>
          ) : null}
        </span>
        <span className="bw-crumb-actions">
          {/* The last commit that changed the page, so a reader can tell how current it is. */}
          {updated ? (
            <span>
              Updated <time dateTime={updated}>{formatDocDate(updated)}</time>
            </span>
          ) : null}
          <CopyPage slug={slugStr} />
          <a
            href={`${GITHUB_EDIT_URL}/${slugStr}.md`}
            target="_blank"
            rel="noopener noreferrer"
            className="bw-crumb-edit"
          >
            <Pencil size={14} {...ICON} />
            Edit on GitHub
          </a>
        </span>
      </div>

      {/* Pages that apply to Bulwark or to Bulwark Lite only say so first */}
      {doc.edition !== "both" && doc.editionNote ? (
        <div className="bw-note bw-note-brand" role="note">
          <b>{doc.edition === "full" ? "Not in Lite." : "Bulwark Lite."}</b> {doc.editionNote}
        </div>
      ) : null}

      <div className="prose-docs bw-docs-title" dangerouslySetInnerHTML={{ __html: doc.html.slice(0, titleEnd) }} />
      {showHeadings ? <OnThisPageRow headings={doc.headings} /> : null}
      <DocsBody html={doc.html.slice(titleEnd)} />

      {prev || next ? (
        <nav className="bw-pager" aria-label="Previous and next page">
          {prev ? (
            <Link docs href={`/docs/${prev.slug}`}>
              <span>Previous</span>
              {prev.title}
            </Link>
          ) : null}
          {next ? (
            <Link docs href={`/docs/${next.slug}`} className="bw-pager-next">
              <span>Next</span>
              {next.title}
            </Link>
          ) : null}
        </nav>
      ) : null}
    </article>
    {showHeadings ? <OnThisPage key={slugStr} headings={doc.headings} /> : null}
    </div>
  );
}

function SectionPage({ section }: { section: DocSection }) {
  return (
    <article className="bw-docs-article">
      <div className="bw-crumb">
        <span>
          <Link docs href="/docs">Docs</Link>
        </span>
        <span className="bw-crumb-actions">
          <CopyPage slug={section.slug} />
        </span>
      </div>
      <div className="prose-docs">
        <h1>{section.label}</h1>
        <p>{section.intro}</p>
      </div>
      <ul className="bw-doclist">
        {section.items.map((item) => (
          <li key={item.slug} data-child={item.parent ? "" : undefined}>
            <Link docs href={`/docs/${item.slug}`}>
              {item.title}
            </Link>
            <p>{item.description}</p>
          </li>
        ))}
      </ul>
    </article>
  );
}
