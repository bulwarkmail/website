"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { createPortal } from "react-dom";
import { Search } from "@/components/icons";
import { useRouter } from "next/navigation";
import { ICON } from "@/lib/icon";
import { docsHostPath } from "@/lib/site";

const OPEN_SEARCH_EVENT = "open-docs-search";

/** Opens the one search dialog (DocsSearch), from any button on the page. */
export const openDocsSearch = () => window.dispatchEvent(new Event(OPEN_SEARCH_EVENT));

export function SearchButton({ large = false }: { large?: boolean }) {
  return (
    <button type="button" onClick={openDocsSearch} className={large ? "bw-searchbtn bw-searchbtn-large" : "bw-searchbtn"}>
      <Search size={large ? 20 : 16} {...ICON} />
      <span>Search the docs</span>
      <kbd className="bw-kbd">/</kbd>
    </button>
  );
}

interface SearchResult {
  title: string;
  slug: string;
  section: string;
  sectionLabel: string;
  edition: "full" | "lite" | "both";
  heading?: { text: string; id: string };
  excerpt: string;
  score: number;
}

const EDITION_TAGS: Record<SearchResult["edition"], string | null> = {
  both: null,
  full: "Not in Lite",
  lite: "Bulwark Lite",
};

function highlightTerms(text: string, query: string) {
  if (!query.trim()) return text;
  const terms = query
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length > 1);
  if (terms.length === 0) return text;

  const pattern = terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  const parts = text.split(new RegExp(`(${pattern})`, "gi"));
  const isTerm = new RegExp(`^(?:${pattern})$`, "i");

  return parts.map((part, i) => (isTerm.test(part) ? <mark key={i}>{part}</mark> : part));
}

/** The search dialog. The docs layout has it once; the buttons and the / key open it. */
export function DocsSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const router = useRouter();

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
    setResults([]);
    setActiveIndex(0);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const typing =
        e.target instanceof HTMLElement &&
        (e.target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName));
      if (((e.metaKey || e.ctrlKey) && e.key === "k") || (e.key === "/" && !typing)) {
        e.preventDefault();
        setOpen(true);
      }
      if (e.key === "Escape") {
        close();
      }
    };
    const handleOpen = () => setOpen(true);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener(OPEN_SEARCH_EVENT, handleOpen);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener(OPEN_SEARCH_EVENT, handleOpen);
    };
  }, [close]);

  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    clearTimeout(debounceRef.current);
    if (!query.trim()) return;
    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/docs-search?q=${encodeURIComponent(query)}`);
        if (!res.ok) throw new Error(res.status === 429 ? "Too many searches. Try again in a minute." : undefined);
        setResults(await res.json());
        setActiveIndex(0);
        setFailure(null);
      } catch (error) {
        setResults([]);
        setFailure((error instanceof Error && error.message.startsWith("Too many") && error.message) || "The search didn't answer. Check your connection and try again.");
      } finally {
        setLoading(false);
      }
    }, 150);
    return () => clearTimeout(debounceRef.current);
  }, [query]);

  // Results are shown grouped by docs section, sections in the order of their
  // best hit. The arrow keys walk the grouped order.
  const groups = useMemo(() => {
    const order: string[] = [];
    const bySection = new Map<string, SearchResult[]>();
    for (const result of results) {
      if (!bySection.has(result.section)) {
        bySection.set(result.section, []);
        order.push(result.section);
      }
      bySection.get(result.section)!.push(result);
    }
    return order.map((section) => ({ section, label: bySection.get(section)![0].sectionLabel, items: bySection.get(section)! }));
  }, [results]);
  const ordered = useMemo(() => groups.flatMap((g) => g.items), [groups]);

  // Scroll active item into view
  useEffect(() => {
    const container = listRef.current;
    if (!container) return;
    const activeEl = container.querySelector(`[data-index="${activeIndex}"]`);
    activeEl?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  const navigateTo = useCallback(
    (result: SearchResult) => {
      const hash = result.heading ? `#${result.heading.id}` : "";
      router.push(docsHostPath(`/docs/${result.slug}${hash}`));
      close();
    },
    [router, close]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((i) => Math.min(i + 1, ordered.length - 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((i) => Math.max(i - 1, 0));
      } else if (e.key === "Enter" && ordered.length > 0) {
        e.preventDefault();
        navigateTo(ordered[activeIndex]);
      }
    },
    [ordered, activeIndex, navigateTo]
  );

  if (!open || typeof document === "undefined") return null;

  const modal = (
    <>
      <div className="bw-docs-scrim" style={{ zIndex: 100 }} onClick={close} />
      <div className="bw-search" role="dialog" aria-modal="true" aria-label="Search the docs">
        <div className="bw-search-panel">
          <div className="bw-search-input">
            <Search size={20} {...ICON} />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => {
                const next = e.target.value;
                setQuery(next);
                if (!next.trim()) {
                  setResults([]);
                  setActiveIndex(0);
                }
              }}
              onKeyDown={handleKeyDown}
              placeholder="Search the docs"
              aria-label="Search the docs"
              autoComplete="off"
            />
            <button type="button" onClick={close} aria-label="Close the search">
              <kbd className="bw-kbd">Esc</kbd>
            </button>
          </div>

          <div ref={listRef} className="bw-search-list">
            {!query ? <p className="bw-search-empty">Type to search the documentation.</p> : null}
            {query && loading && ordered.length === 0 ? <p className="bw-search-empty">Searching.</p> : null}
            {query && !loading && failure ? <p className="bw-search-empty" role="alert">{failure}</p> : null}
            {query && !loading && !failure && ordered.length === 0 ? (
              <p className="bw-search-empty">
                Nothing matches &ldquo;{query}&rdquo;. Try another word, or check the spelling.
              </p>
            ) : null}

            {groups.map((group) => (
              <div key={group.section}>
                <div className="bw-search-group">{group.label}</div>
                {group.items.map((result) => {
                  const i = ordered.indexOf(result);
                  return (
                    <button
                      key={`${result.slug}-${result.heading?.id ?? "doc"}`}
                      type="button"
                      data-index={i}
                      data-active={i === activeIndex}
                      onClick={() => navigateTo(result)}
                      onMouseMove={() => setActiveIndex(i)}
                      className="bw-search-row"
                    >
                      <b>
                        {result.heading ? (
                          <>
                            {result.title}: {highlightTerms(result.heading.text, query)}
                          </>
                        ) : (
                          highlightTerms(result.title, query)
                        )}
                      </b>
                      <span>{highlightTerms(result.excerpt, query)}</span>
                      {EDITION_TAGS[result.edition] ? <small>{EDITION_TAGS[result.edition]}</small> : null}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          <div className="bw-search-foot">
            <span>
              <kbd className="bw-kbd">↑</kbd>
              <kbd className="bw-kbd">↓</kbd> to move
            </span>
            <span>
              <kbd className="bw-kbd">Enter</kbd> to open
            </span>
            <span>
              {ordered.length} result{ordered.length !== 1 ? "s" : ""}
            </span>
          </div>
        </div>
      </div>
    </>
  );

  return createPortal(modal, document.body);
}
