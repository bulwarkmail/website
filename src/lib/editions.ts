// Which edition a docs page applies to, for the note at the top of the page
// and the tag in search results. Kept free of node imports on purpose: docs.ts
// reads the filesystem and must never reach a client bundle.

/** Which edition a page applies to. Front-matter `edition:`; defaults to both. */
export type DocEdition = "full" | "lite" | "both";

/** `page` names the page in the error for a value that isn't an edition. */
export function parseEdition(value: unknown, page: string): DocEdition {
  if (value === undefined || value === "both") return "both";
  if (value === "full" || value === "lite") return value;
  throw new Error(`docs/${page}.md has edition: ${String(value)}. It is full, lite or both.`);
}
