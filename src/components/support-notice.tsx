"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight } from "@/components/icons";
import { ICON } from "@/lib/icon";

/**
 * The bar above the nav on every page: support plans are planned, and where to
 * ask for a reminder. Left out on the support pages, where the link would lead
 * to itself.
 */
export function SupportNotice({ wide = false }: { wide?: boolean }) {
  const path = usePathname();
  if (path === "/support" || path?.startsWith("/support/")) return null;
  return (
    <aside className="bw-notice" aria-label="Announcement">
      <div className={wide ? "bw-w bw-w-docs" : "bw-w"}>
        <div className="bw-notice-in">
          <span>Support plans for Bulwark are coming.</span>
          <Link href="/support">
            Get a free reminder <ArrowRight size={14} {...ICON} />
          </Link>
        </div>
      </div>
    </aside>
  );
}
