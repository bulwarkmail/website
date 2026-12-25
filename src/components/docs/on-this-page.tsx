"use client";

import { useEffect, useState } from "react";
import type { DocHeading } from "@/lib/docs";

/** The headings of the page, with the one being read marked. */
function HeadingList({ headings }: { headings: DocHeading[] }) {
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => {
    const mark = () => {
      let last: string | null = null;
      for (const { id } of headings) {
        const top = document.getElementById(id)?.getBoundingClientRect().top;
        if (top === undefined || top > 120) break;
        last = id;
      }
      setCurrent(last);
    };
    mark();
    window.addEventListener("scroll", mark, { passive: true });
    return () => window.removeEventListener("scroll", mark);
  }, [headings]);

  return (
    <ul>
      {headings.map(({ id, text }) => (
        <li key={id}>
          <a href={`#${id}`} aria-current={id === current ? "location" : undefined}>
            {text}
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Beside the text on a wide screen. */
export function OnThisPage({ headings }: { headings: DocHeading[] }) {
  return (
    <nav className="bw-toc" aria-labelledby="on-this-page">
      <h2 id="on-this-page">On this page</h2>
      <HeadingList headings={headings} />
    </nav>
  );
}

/** One row under the title everywhere else. */
export function OnThisPageRow({ headings }: { headings: DocHeading[] }) {
  return (
    <details
      className="bw-toc-row"
      onClick={(event) => {
        if (event.target instanceof HTMLAnchorElement) event.currentTarget.open = false;
      }}
    >
      <summary>On this page</summary>
      <ul>
        {headings.map(({ id, text }) => (
          <li key={id}>
            <a href={`#${id}`}>{text}</a>
          </li>
        ))}
      </ul>
    </details>
  );
}
