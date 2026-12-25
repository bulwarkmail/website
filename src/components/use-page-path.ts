"use client";

import { usePathname } from "next/navigation";
import { DOCS_HOST } from "@/lib/site";

/**
 * The path of this page as the source writes it: /docs/guides/x for a docs page
 * and /docs for their start page. The server renders a docs page at that path,
 * the browser has it at /guides/x on the docs host, and both have to agree.
 */
export function usePagePath(): string {
  const path = usePathname();
  if (typeof window === "undefined" || window.location.hostname !== DOCS_HOST) return path;
  if (path === "/docs" || path.startsWith("/docs/")) return path;
  return path === "/" ? "/docs" : `/docs${path}`;
}
