"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { docsHostPath } from "@/lib/site";

/** Sends a reader whose link names a heading that moved (lib/docs-moves.ts) to where it is now. */
export function MovedHeading({ moved }: { moved: Record<string, string> }) {
  const router = useRouter();
  useEffect(() => {
    const follow = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (id && !document.getElementById(id) && Object.hasOwn(moved, id)) router.replace(docsHostPath(`/docs/${moved[id]}`));
    };
    follow();
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, [moved, router]);
  return null;
}
