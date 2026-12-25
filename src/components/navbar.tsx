"use client";

import { useState, useSyncExternalStore } from "react";
import { ArrowRight, GitHub, Menu, Star, X, Sun, Moon } from "@/components/icons";
import Link from "@/components/site-link";
import { useTheme } from "@/components/theme-provider";
import { BulwarkMark } from "@/components/bulwark-mark";
import { ICON } from "@/lib/icon";
import { GITHUB_REPO } from "@/lib/site";
import { formatStars } from "@/lib/github-stars";
import { useStars } from "@/components/stars-provider";
import { AccountControl, AccountRows } from "@/components/account-control";
import { SupportNotice } from "@/components/support-notice";

// One link per kind of reader, then the docs and the extension directory.
// Install is the Get started button; Sponsor is in the sponsor bar and footer.
const navLinks = [
  { label: "Hosting providers", href: "/hosting-providers" },
  { label: "Organisations", href: "/organisations" },
  { label: "Small business", href: "/small-business" },
  { label: "Homelab", href: "/homelab" },
  { label: "Docs", href: "/docs" },
  { label: "Extensions", href: "https://extensions.bulwarkmail.org/" },
];

/**
 * The nav sits on the field, together with the hero below it. It is not
 * sticky and has no scroll state. Every control in it is 36px high.
 */
export function Navbar() {
  const stars = useStars();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { setTheme, resolvedTheme } = useTheme();
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const dark = mounted && resolvedTheme === "dark";

  return (
    <>
      <SupportNotice />
      <header className="bw-field bw-nav-main">
        <div className="bw-w">
          <div className="bw-nav-in">
            <Link
              href="/"
              className="bw-brandmark"
              onContextMenu={(e) => {
                e.preventDefault();
                window.location.href = "/brand";
              }}
            >
              <BulwarkMark size={24} color="currentColor" />
              <span>Bulwark</span>
            </Link>
  
            <nav className="bw-nav-links" aria-label="Main">
              {navLinks.map((link) => (
                <Link key={link.href} href={link.href}>
                  {link.label}
                </Link>
              ))}
            </nav>
  
            <div className="bw-nav-r">
              <div className="bw-gh-wrap">
                <a
                  href={GITHUB_REPO}
                  data-star=""
                  className="bw-btn bw-btn-ghost bw-btn-sm bw-gh"
                  aria-label={stars === null ? "Star Bulwark on GitHub" : `Star Bulwark on GitHub, ${stars} stars`}
                >
                  <GitHub size={16} {...ICON} />
                  {stars === null ? null : (
                    <span className="bw-gh-count">
                      <Star size={14} {...ICON} />
                      {formatStars(stars)}
                    </span>
                  )}
                </a>
                <span className="bw-gh-note" aria-hidden="true" hidden={mobileOpen}>
                  Star the repo
                </span>
              </div>
              <button
                type="button"
                onClick={() => setTheme(dark ? "light" : "dark")}
                className="bw-iconbtn"
                aria-label="Switch between light and dark"
              >
                {dark ? <Sun size={16} {...ICON} /> : <Moon size={16} {...ICON} />}
              </button>
              <AccountControl className="bw-nav-desk" />
              <Link href="/#install" className="bw-btn bw-btn-sm">
                Get started
                <ArrowRight size={16} {...ICON} />
              </Link>
              <button
                type="button"
                className="bw-iconbtn bw-nav-phone"
                onClick={() => setMobileOpen(!mobileOpen)}
                aria-label={mobileOpen ? "Close the menu" : "Open the menu"}
                aria-expanded={mobileOpen}
              >
                {mobileOpen ? <X size={20} {...ICON} /> : <Menu size={20} {...ICON} />}
              </button>
            </div>
          </div>
  
          {mobileOpen ? (
            <nav className="bw-nav-menu bw-nav-phone" aria-label="Main">
              {navLinks.map((link) => (
                <Link key={link.href} href={link.href} onClick={() => setMobileOpen(false)}>
                  {link.label}
                </Link>
              ))}
              <AccountRows onChoose={() => setMobileOpen(false)} />
              <Link href="/#install" className="bw-btn" onClick={() => setMobileOpen(false)}>
                Get started
                <ArrowRight size={16} {...ICON} />
              </Link>
            </nav>
          ) : null}
        </div>
      </header>
    </>
  );
}
