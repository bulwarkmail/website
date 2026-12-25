import type { Element, Root } from "hast";
import { docsHostPath, siteUrl } from "./site.ts";

/**
 * Rehype plugin. The markdown links pages as /docs/guides/x and /download, as
 * the rest of the source does. The docs are on a host of their own, so a docs
 * page becomes /guides/x and any other page its full address. Runs after
 * rehype-raw, so links in HTML count too.
 */
export function rehypeDocsLinks() {
  const walk = (parent: Root | Element) => {
    for (const child of parent.children) {
      if (child.type !== "element") continue;
      const href = child.properties?.href;
      if (child.tagName === "a" && typeof href === "string" && /^\/(?!\/)/.test(href)) {
        child.properties.href = /^\/docs(?=[/?#]|$)/.test(href) ? docsHostPath(href) : siteUrl(href);
      }
      walk(child);
    }
  };
  return (tree: Root) => walk(tree);
}
