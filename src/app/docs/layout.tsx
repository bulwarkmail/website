import { getDocSections } from "@/lib/docs";
import { DocsSidebar } from "@/components/docs/docs-sidebar";
import { DocsNavbar } from "@/components/docs/docs-navbar";
import { Footer } from "@/components/footer";

export default function DocsLayout({ children }: { children: React.ReactNode }) {
  const sections = getDocSections();

  return (
    <div className="min-h-screen">
      <DocsNavbar />
      {/* DocsSidebar renders the phone bar (a full grid row), the phone drawer
          and the desktop sidebar; the page sits in the second column. */}
      <div className="bw-docs">
        <DocsSidebar
          sections={sections.map((s) => ({
            slug: s.slug,
            label: s.label,
            items: s.items.map(({ title, slug, parent }) => ({ title, slug, parent })),
          }))}
        />
        <main className="bw-docs-main">{children}</main>
      </div>
      <Footer docs />
    </div>
  );
}
