import type { Element, Root, RootContent } from "hast";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import manifest from "@/generated/screenshots.json";
import { parsePicture, type PictureBlock } from "./picture-block";

// ```picture blocks (lib/picture-block.ts) as a figure with the numbers over
// the picture and the list with the same numbers below it.

const images: Record<string, { width: number; height: number } | undefined> = manifest.images;

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const inline = unified().use(remarkParse).use(remarkGfm).use(remarkRehype).use(rehypeStringify);

/** One line of markdown as HTML, without the paragraph around it. */
const lineHtml = (text: string) => String(inline.processSync(text)).replace(/^<p>|<\/p>\s*$/g, "");

function pictureHtml({ name, alt, width, markers }: PictureBlock): string {
  const img = (theme: "light" | "dark") => {
    const size = images[`${theme}-${name}`];
    return `<img class="theme-${theme}-only" src="/screenshots/${theme}-${name}.webp" alt="${escapeHtml(alt)}"${
      size ? ` width="${size.width}" height="${size.height}"` : ""
    }${width ? ` data-width="${width}"` : ""}>`;
  };
  const circles = markers
    .map((m, i) => `<span class="bw-marker" style="left:${m.x}%;top:${m.y}%" aria-hidden="true">${i + 1}</span>`)
    .join("");
  const list = markers.length > 0 ? `<ol class="bw-marks">${markers.map((m) => `<li>${lineHtml(m.text)}</li>`).join("")}</ol>` : "";
  return `<figure class="bw-picture"${width ? ` style="max-width:${width}px"` : ""}><a class="bw-picture-open" href="/screenshots/light-${name}.webp">${img("light")}${img("dark")}${circles}</a></figure>${list}`;
}

function sourceOf(node: Element): string | null {
  if (node.tagName !== "pre") return null;
  const code = node.children.find((c): c is Element => c.type === "element" && c.tagName === "code");
  const classes = code?.properties.className;
  if (!code || !Array.isArray(classes) || !classes.includes("language-picture")) return null;
  return code.children.map((c) => (c.type === "text" ? c.value : "")).join("");
}

/** Rehype plugin. Has to run before rehype-raw, which parses what it emits. */
export function rehypePictures() {
  const walk = (parent: Root | Element) => {
    parent.children.forEach((child, i) => {
      if (child.type !== "element") return;
      const source = sourceOf(child);
      if (source === null) walk(child);
      else (parent.children as RootContent[])[i] = { type: "raw", value: pictureHtml(parsePicture(source)) };
    });
  };
  return (tree: Root) => walk(tree);
}
