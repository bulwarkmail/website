"use client";

import Link from "@/components/site-link";
import { usePagePath } from "@/components/use-page-path";
import { ArrowRight } from "@/components/icons";
import { ICON } from "@/lib/icon";

/**
 * The bar above the nav on every page: support plans are planned, and where to
 * ask for a reminder. Left out on the support pages, where the link would lead
 * to itself.
 */
export function SupportNotice({ docs = false }: { docs?: boolean }) {
  const path = usePagePath();
  if (path === "/support" || path.startsWith("/support/")) return null;
  return (
    <aside className="bw-notice" aria-label="Announcement">
      <div className={docs ? "bw-w bw-w-docs" : "bw-w"}>
        <div className="bw-notice-in">
          <span>Support plans for Bulwark are coming.</span>
          <Link docs={docs} href="/support">
            Get a free reminder <ArrowRight size={14} {...ICON} />
          </Link>
        </div>
      </div>
    </aside>
  );
}
