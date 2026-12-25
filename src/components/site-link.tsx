import type { ComponentProps } from "react";
import NextLink from "next/link";
import { docsHostPath, siteUrl } from "@/lib/site";

type Props = Omit<ComponentProps<"a">, "href"> & {
  /** A path as the source writes it, /docs/guides/x or /download, or a full address. */
  href: string;
  /** The page with the link is on the docs host. */
  docs?: boolean;
};

/**
 * A link of this site. On its own host it is a next/link. A link to the other
 * host is a plain one with the full address: the router can neither prefetch
 * nor open a page of another origin.
 */
export default function Link({ href, docs = false, ...props }: Props) {
  if (!href.startsWith("/")) return <NextLink href={href} {...props} />;
  const toDocs = /^\/docs(?=[/?#]|$)/.test(href);
  if (toDocs === docs) return <NextLink href={docs ? docsHostPath(href) : href} {...props} />;
  return <a href={siteUrl(href)} {...props} />;
}
