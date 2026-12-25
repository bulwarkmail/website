"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "@/components/site-link";
import { usePagePath } from "@/components/use-page-path";
import { Menu, Search, X } from "@/components/icons";
import { ICON } from "@/lib/icon";
import { DocsSearch, openDocsSearch, SearchButton } from "./docs-search";

interface SidebarPage {
  title: string;
  slug: string;
  /** The page this one is listed under. */
  parent?: string;
}

interface SidebarSection {
  slug: string;
  label: string;
  items: SidebarPage[];
}

/**
 * The page list. Only the group of the current page is open, and in it only the
 * pages below the current one, so the list stays short enough to read. A group's
 * name leads to its own page, which opens it.
 */
function PageList({ sections, path, onNavigate }: { sections: SidebarSection[]; path: string; onNavigate: () => void }) {
  const slug = path.replace(/^\/docs\/?/, "");
  const group = sections.find((s) => s.slug === slug || s.items.some((p) => p.slug === slug));
  const page = group?.items.find((p) => p.slug === slug);
  const branch = page?.parent ?? page?.slug;

  const row = (to: string, title: string, className: string) => (
    <Link docs href={`/docs/${to}`} onClick={onNavigate} className={className} aria-current={to === slug ? "page" : undefined}>
      {title}
    </Link>
  );

  return (
    <ul className="bw-side-list">
      {sections.map((section) => (
        <li key={section.slug}>
          {row(section.slug, section.label, "bw-side-group")}
          {section === group ? (
            <ul>
              {section.items
                .filter((item) => !item.parent)
                .map((item) => (
                  <li key={item.slug}>
                    {row(item.slug, item.title, "bw-side-item")}
                    {item.slug === branch && section.items.some((p) => p.parent === item.slug) ? (
                      <ul>
                        {section.items
                          .filter((p) => p.parent === item.slug)
                          .map((p) => (
                            <li key={p.slug}>{row(p.slug, p.title, "bw-side-item bw-side-child")}</li>
                          ))}
                      </ul>
                    ) : null}
                  </li>
                ))}
            </ul>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

/** Scrolls the list, and only the list, so that the current page is in view. */
function showCurrent(list: HTMLElement | null) {
  const current = list?.querySelector<HTMLElement>('[aria-current="page"]');
  if (!list || !current) return;
  const [box, row] = [list.getBoundingClientRect(), current.getBoundingClientRect()];
  if (row.top < box.top + 48 || row.bottom > box.bottom - 48) list.scrollTop += row.top - box.top - box.height / 3;
}

export function DocsSidebar({ sections }: { sections: SidebarSection[] }) {
  const path = usePagePath();
  // The phone drawer is "open for this page": a route change closes it without
  // an effect, because the new path no longer matches.
  const [openFor, setOpenFor] = useState<string | null>(null);
  const drawerOpen = openFor === path;
  const close = useCallback(() => setOpenFor(null), []);
  const sideRef = useRef<HTMLElement>(null);
  const drawerRef = useRef<HTMLDialogElement>(null);

  useEffect(() => showCurrent(sideRef.current), [path]);

  useEffect(() => {
    const drawer = drawerRef.current;
    if (!drawerOpen || !drawer) return;
    drawer.showModal();
    showCurrent(drawer);
    return () => drawer.close();
  }, [drawerOpen]);

  const slug = path.replace(/^\/docs\/?/, "");
  const group = sections.find((s) => s.slug === slug || s.items.some((p) => p.slug === slug));
  const current = group?.items.find((p) => p.slug === slug)?.title ?? group?.label ?? "All pages";

  return (
    <>
      {/* Phone: one line under the nav with the current page and the search */}
      <div className="bw-docs-bar">
        <button type="button" onClick={() => setOpenFor(path)} aria-haspopup="dialog" aria-label={`Page list. Current page: ${current}`}>
          <Menu size={18} {...ICON} />
          <span>{current}</span>
        </button>
        <button type="button" aria-label="Search the docs" onClick={openDocsSearch}>
          <Search size={18} {...ICON} />
        </button>
      </div>

      <dialog
        ref={drawerRef}
        className="bw-docs-drawer"
        aria-label="Documentation pages"
        onClose={close}
        onClick={(event) => {
          if (event.target === drawerRef.current) close();
        }}
      >
        <div className="bw-docs-drawer-in">
          <div className="bw-docs-drawer-head">
            <Link docs href="/docs" onClick={close}>
              Documentation
            </Link>
            <button type="button" className="bw-iconbtn" onClick={close} aria-label="Close the page list">
              <X size={18} {...ICON} />
            </button>
          </div>
          <nav aria-label="Documentation pages">
            <PageList sections={sections} path={path} onNavigate={close} />
          </nav>
        </div>
      </dialog>

      <aside className="bw-docs-side" ref={sideRef}>
        {/* The start page has the search above its rows. */}
        {path === "/docs" ? null : <SearchButton />}
        <nav aria-label="Documentation pages">
          <PageList sections={sections} path={path} onNavigate={close} />
        </nav>
      </aside>
      <DocsSearch />
    </>
  );
}
