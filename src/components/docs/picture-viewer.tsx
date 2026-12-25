"use client";

import { useEffect, useRef } from "react";
import { X } from "@/components/icons";
import { ICON } from "@/lib/icon";

/**
 * A picture of a docs page, large. It shows a copy of the link the reader
 * clicked, numbers included. On a phone it is wider than the screen and
 * scrolls, because a whole window scaled down to a phone can't be read.
 */
export function PictureViewer({ link, onClose }: { link: HTMLAnchorElement | null; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    const body = bodyRef.current;
    if (!link || !dialog || !body) return;
    const shown = [...link.querySelectorAll("img")].find((img) => img.offsetParent !== null);
    const frame = document.createElement("div");
    frame.className = "bw-viewer-frame";
    frame.append(...[...link.childNodes].map((node) => node.cloneNode(true)));
    const width = Number(shown?.dataset.width) || 1280;
    frame.style.setProperty("--w", `${width}px`);
    for (const sized of frame.querySelectorAll("source, img")) sized.setAttribute("sizes", `${width}px`);
    body.replaceChildren(frame);
    if (shown) dialog.setAttribute("aria-label", shown.alt);
    dialog.showModal();
    return () => {
      dialog.close();
      body.replaceChildren();
    };
  }, [link]);

  return (
    <dialog
      ref={dialogRef}
      className="bw-viewer"
      onClose={onClose}
      onClick={(event) => {
        // A click beside the picture closes it, like the button.
        if (event.target === dialogRef.current || event.target === bodyRef.current) onClose();
      }}
    >
      <button type="button" className="bw-iconbtn bw-viewer-close" onClick={onClose} aria-label="Close the picture">
        <X size={20} {...ICON} />
      </button>
      <div ref={bodyRef} className="bw-viewer-body" />
    </dialog>
  );
}
