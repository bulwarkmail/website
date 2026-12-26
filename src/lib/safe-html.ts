import type { Element, Root, RootContent } from "hast";

// What a page made from markdown may link to and hold. Runs after everything
// that adds HTML to the tree.

const LINKS = ["href", "src", "action", "formAction", "poster", "data", "xLinkHref"];
// Not style: the diagrams that docs-figures.ts puts into a page bring their own.
const ACTIVE = new Set(["script", "iframe", "object", "embed", "form", "base", "meta", "link"]);

/** Whether an address is https, http, mailto, a path or a fragment. Browsers ignore spaces, tabs and line breaks in front of and inside a scheme, so they don't count here. */
export function safeAddress(address: string): boolean {
  const scheme = address.replace(/[\u0000-\u0020\u007f-\u00a0]/g, "").match(/^([^/?#:]*):/)?.[1];
  return scheme === undefined || ["http", "https", "mailto"].includes(scheme.toLowerCase());
}

/** Rehype plugin: drops elements that run or load something of their own, event handlers, and links to any other kind of address. */
export function rehypeSafeHtml() {
  const clean = (parent: Root | Element) => {
    parent.children = (parent.children as RootContent[]).filter((node) => node.type !== "element" || !ACTIVE.has(node.tagName)) as typeof parent.children;
    for (const child of parent.children) {
      if (child.type !== "element") continue;
      for (const [name, value] of Object.entries(child.properties)) {
        if (/^on/i.test(name) || name === "srcDoc" || (LINKS.includes(name) && !safeAddress(String(value)))) delete child.properties[name];
      }
      clean(child);
    }
  };
  return (tree: Root) => clean(tree);
}
