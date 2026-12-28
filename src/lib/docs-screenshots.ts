import type { Element, Root, RootContent } from "hast";
import manifest from "@/generated/screenshots.json";

// Screenshots in the docs are plain <img> tags pointing at the originals in
// public/screenshots. This swaps each for the sized AVIF and WebP files
// scripts/build-images.mjs builds, loaded lazily: the hidden theme's copy
// (display:none) is then never fetched at all. It also makes each one a link
// that opens it large (components/docs/picture-viewer.tsx).

type Entry = { hash: string; width: number; height: number; widths: number[] };
const images: Record<string, Entry> = manifest.images;

const SCREENSHOT_SRC = /^\/screenshots\/([\w-]+)\.webp$/;
/** The docs column is at most 820px wide (.bw-docs-article). */
const COLUMN = 820;

function srcSet(name: string, entry: Entry, ext: string) {
  return entry.widths.map((w) => `/_img/${name}.${entry.hash}.${w}.${ext} ${w}w`).join(", ");
}

/** The width of what the screenshot shows, in browser pixels: whole windows are taken at 4x, crops at 2x. */
const windowWidth = (entry: Entry) => Math.round(entry.width / (entry.width >= 3840 ? 4 : 2));

function picture(img: Element, linked: boolean): Element | null {
  const src = img.properties?.src;
  const match = typeof src === "string" ? src.match(SCREENSHOT_SRC) : null;
  const entry = match ? images[match[1]] : undefined;
  if (!match || !entry) return null;
  const name = match[1];
  const { dataWidth, className, ...properties } = img.properties;
  const width = Number(dataWidth) || windowWidth(entry);
  const sizes = `(max-width: 900px) 100vw, ${Math.min(width, COLUMN)}px`;
  const fallback = entry.widths.includes(1280) ? 1280 : entry.widths[entry.widths.length - 1];
  const largest = `/_img/${name}.${entry.hash}.${entry.widths[entry.widths.length - 1]}.webp`;
  const element: Element = {
    type: "element",
    tagName: "picture",
    properties: { className: ["bw-pic"] },
    children: [
      {
        type: "element",
        tagName: "source",
        properties: { type: "image/avif", srcSet: srcSet(name, entry, "avif"), sizes },
        children: [],
      },
      {
        ...img,
        properties: {
          ...properties,
          ...(linked ? { className } : {}),
          src: `/_img/${name}.${entry.hash}.${fallback}.webp`,
          srcSet: srcSet(name, entry, "webp"),
          sizes,
          loading: "lazy",
          decoding: "async",
          dataWidth: String(width),
        },
      },
    ],
  };
  if (linked) return element;
  return {
    type: "element",
    tagName: "a",
    properties: { className: ["bw-picture-open", ...(Array.isArray(className) ? className : [])], href: largest },
    children: [element],
  };
}

/** Runs after rehype-raw, so the <img> tags written in the markdown are elements. */
export function rehypeScreenshots() {
  const walk = (parent: Root | Element, linked: boolean) => {
    parent.children.forEach((child, index) => {
      if (child.type !== "element") return;
      if (child.tagName === "img") {
        const replaced = picture(child, linked);
        if (replaced) (parent.children as RootContent[])[index] = replaced;
        return;
      }
      if (child.tagName !== "picture") walk(child, linked || child.tagName === "a");
    });
  };
  return (tree: Root) => walk(tree, false);
}
