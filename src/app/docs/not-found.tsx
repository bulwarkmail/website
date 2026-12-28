import Link from "@/components/site-link";

/** An address of the docs host that no page has. The page list and the search stay around it. */
export default function DocsNotFound() {
  return (
    <div className="bw-docs-article prose-docs">
      <h1>This page does not exist</h1>
      <p>
        The address may be mistyped, or the page may have a new name. Search the docs, pick a page from the list, or{" "}
        <Link docs href="/docs">
          go to the start of the docs
        </Link>
        . If a link brought you here,{" "}
        <a href="https://github.com/bulwarkmail/website/issues">report it on GitHub</a>.
      </p>
    </div>
  );
}
