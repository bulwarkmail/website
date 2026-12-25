"use client";

import { useSyncExternalStore } from "react";
import Link from "@/components/site-link";
import { Sun, Moon } from "@/components/icons";
import { useTheme } from "@/components/theme-provider";
import { BulwarkMark } from "@/components/bulwark-mark";
import { ICON } from "@/lib/icon";
import { siteUrl } from "@/lib/site";
import { AccountControl } from "@/components/account-control";
import { SupportNotice } from "@/components/support-notice";

const links = [
  { label: "Docs", href: "/docs" },
  { label: "Getting started", href: "/docs/getting-started/introduction" },
  { label: "Deployment", href: "/docs/deployment/docker" },
  { label: "Features", href: "/docs/features/email" },
  { label: "Guides", href: "/docs/guides" },
  // The page people look for when something is broken, one click from every docs page.
  { label: "Troubleshooting", href: "/docs/guides/troubleshooting" },
  { label: "GitHub", href: "https://github.com/bulwarkmail/webmail" },
];

/**
 * The docs nav is the same field as the landing nav, and it stays at the top
 * while a long page scrolls. On a phone the page menu and the search live in
 * the bar below it (docs-sidebar.tsx).
 */
export function DocsNavbar() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const dark = mounted && resolvedTheme === "dark";

  return (
    <>
      <SupportNotice docs />
      <header className="bw-field bw-docs-nav">
        <div className="bw-w bw-w-docs">
          <div className="bw-nav-in">
            <Link
              docs
              href="/"
              className="bw-brandmark"
              onContextMenu={(e) => {
                e.preventDefault();
                window.location.href = siteUrl("/brand");
              }}
            >
              <BulwarkMark size={24} color="currentColor" />
              <span>Bulwark</span>
            </Link>
  
            <nav className="bw-nav-links" aria-label="Documentation">
              {links.map((link) => (
                <Link docs key={link.href} href={link.href}>
                  {link.label}
                </Link>
              ))}
            </nav>
  
            <div className="bw-nav-r">
              <button
                type="button"
                onClick={() => setTheme(dark ? "light" : "dark")}
                className="bw-iconbtn"
                aria-label="Switch between light and dark"
              >
                {dark ? <Sun size={16} {...ICON} /> : <Moon size={16} {...ICON} />}
              </button>
              <AccountControl />
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
