"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "@/components/icons";
import { useMenu } from "@/components/use-menu";
import { ICON } from "@/lib/icon";
import { siteUrl } from "@/lib/site";

type State = "idle" | "copied" | "failed";

const LABEL: Record<State, string> = { idle: "Copy page", copied: "Copied", failed: "Copying failed" };

/** Puts the text of an address on the clipboard. */
async function copyFrom(address: string) {
  const load = async () => {
    const res = await fetch(address);
    if (!res.ok) throw new Error(String(res.status));
    return res.text();
  };
  // Safari only lets a click write to the clipboard at once, so it gets the
  // text as a promise; Firefox before 127 has no ClipboardItem.
  if (typeof ClipboardItem === "undefined") return navigator.clipboard.writeText(await load());
  const blob = load().then((text) => new Blob([text], { type: "text/plain" }));
  return navigator.clipboard.write([new ClipboardItem({ "text/plain": blob })]);
}

/** The docs page as markdown: to copy, to open, or to hand to an assistant by its address. */
export function CopyPage({ slug }: { slug: string }) {
  const { open, close, wrapRef, buttonProps, menuProps } = useMenu();
  const [state, setState] = useState<State>("idle");
  const reset = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(reset.current), []);

  const address = siteUrl(`/docs/${slug}.md`);
  // Copying and viewing stay on the host the page came from, the beta site for example.
  const path = new URL(address).pathname;
  const ask = encodeURIComponent(`Read ${address} so I can ask you questions about it.`);

  const copy = async () => {
    close();
    let next: State = "copied";
    try {
      await copyFrom(path);
    } catch {
      next = "failed";
    }
    setState(next);
    window.clearTimeout(reset.current);
    reset.current = window.setTimeout(() => setState("idle"), 2500);
  };

  const entry = { role: "menuitem", tabIndex: -1 } as const;
  const away = { ...entry, target: "_blank", rel: "noopener noreferrer", onClick: close } as const;

  return (
    <div className="bw-copypage" ref={wrapRef}>
      <button {...buttonProps} className="bw-crumb-edit">
        <span aria-live="polite">{LABEL[state]}</span>
        <ChevronDown size={14} {...ICON} />
      </button>
      {open ? (
        <div {...menuProps} className="bw-menu" aria-label="Copy page">
          <button type="button" {...entry} onClick={copy}>
            Copy as Markdown
          </button>
          {/* Plain links: the .md address is a file, not a page the router knows. */}
          <a href={path} {...entry} onClick={close}>
            View as Markdown
          </a>
          <a href={`https://claude.ai/new?q=${ask}`} {...away}>
            Open in Claude
          </a>
          <a href={`https://chatgpt.com/?q=${ask}`} {...away}>
            Open in ChatGPT
          </a>
        </div>
      ) : null}
    </div>
  );
}
