// The Bulwark account hint. Sites with their own session (the licence portal,
// the extension directory) set the bw_account cookie on *.bulwarkmail.org when
// someone signs in, so this site can show who is signed in. It is for display
// only: the value is untrusted text and never authorises anything.
//
// The value is base64url (no padding) of UTF-8 JSON {"v":1,"n":"<name>","g":"<github login>"}.
// The pre-paint script in app/layout.tsx repeats the same checks in plain JS.
//
// This file has no imports so `node --test` can load it as it is.

export const ACCOUNT_COOKIE = "bw_account";
export const THEME_COOKIE = "bw_theme";

/** The longest name shown. The sites that write the cookie cut it to 60 already. */
const MAX_NAME = 60;
/** GitHub's rules for a login: letters, digits and single hyphens, at most 39 characters. */
const GITHUB_LOGIN = /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/;
/** A cookie this long is not one of ours. */
const MAX_VALUE = 2048;

export interface BulwarkAccount {
  /** Display name, trimmed and at most 60 characters. */
  name: string;
  /** GitHub login, when the account has GitHub linked. */
  github?: string;
}

/** The value of one cookie from a document.cookie string, or null. */
export function readCookie(cookies: string, name: string): string | null {
  for (const part of cookies.split(";")) {
    const eq = part.indexOf("=");
    if (eq < 0) continue;
    if (part.slice(0, eq).trim() === name) return part.slice(eq + 1).trim();
  }
  return null;
}

function decodeBase64Url(value: string): string | null {
  if (!/^[A-Za-z0-9_-]+={0,2}$/.test(value)) return null;
  const b64 = value.replace(/=+$/, "").replace(/-/g, "+").replace(/_/g, "/");
  const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
  let binary: string;
  try {
    binary = atob(padded);
  } catch {
    return null;
  }
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

/** Decodes a bw_account value. Anything that isn't a valid version 1 hint gives null. */
export function decodeAccount(value: string | null | undefined): BulwarkAccount | null {
  if (!value || value.length > MAX_VALUE) return null;
  const json = decodeBase64Url(value);
  if (json === null) return null;
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    return null;
  }
  if (typeof data !== "object" || data === null || Array.isArray(data)) return null;
  const { v, n, g } = data as Record<string, unknown>;
  if (v !== 1 || typeof n !== "string") return null;
  const name = Array.from(n.replace(/\s+/g, " ").trim()).slice(0, MAX_NAME).join("").trim();
  if (!name) return null;
  const account: BulwarkAccount = { name };
  if (typeof g === "string" && GITHUB_LOGIN.test(g)) account.github = g;
  return account;
}

/** The account in a document.cookie string, or null when nobody is signed in. */
export function accountFromCookies(cookies: string): BulwarkAccount | null {
  return decodeAccount(readCookie(cookies, ACCOUNT_COOKIE));
}

/** First letter of the first and the last word, upper-cased: one or two characters. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "";
  const first = Array.from(words[0])[0];
  const last = words.length > 1 ? Array.from(words[words.length - 1])[0] : "";
  return (first + last).toUpperCase();
}

/** The GitHub profile picture of a linked account, sized for the 24px square (twice for sharp screens). */
export function avatarUrl(account: BulwarkAccount): string | null {
  return account.github ? `https://avatars.githubusercontent.com/${account.github}?s=48` : null;
}

/** The first word of the name, for the account button. */
export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? "";
}

const PORTAL = "https://license.bulwarkmail.org";

/** Signs in at the licence portal and comes back to `here` (an absolute URL). */
export function signInUrl(here: string): string {
  return `${PORTAL}/api/auth/login?next=${encodeURIComponent(here)}`;
}

/** Signs out everywhere and comes back to `here` (an absolute URL). */
export function signOutUrl(here: string): string {
  return `${PORTAL}/api/auth/signout?next=${encodeURIComponent(here)}`;
}

/** The shared account menu, in the same order and words on every Bulwark site. */
export function accountMenu(here: string): { label: string; href: string }[] {
  return [
    { label: "Account", href: `${PORTAL}/account` },
    { label: "Extensions", href: "https://extensions.bulwarkmail.org/dashboard" },
    { label: "Sign-in and security", href: "https://id.bulwarkmail.org/if/user/#/settings" },
    { label: "Sign out", href: signOutUrl(here) },
  ];
}

/**
 * The Set-Cookie string for the shared theme choice. On bulwarkmail.org it
 * goes to every subdomain and needs HTTPS; elsewhere (localhost) it stays on
 * the host. Null clears it.
 */
export function themeCookie(theme: "light" | "dark" | null, hostname: string): string {
  const shared = hostname === "bulwarkmail.org" || hostname.endsWith(".bulwarkmail.org");
  const parts = [
    `${THEME_COOKIE}=${theme ?? ""}`,
    "Path=/",
    `Max-Age=${theme ? 31536000 : 0}`,
    "SameSite=Lax",
  ];
  if (shared) parts.push("Domain=bulwarkmail.org", "Secure");
  return parts.join("; ");
}

/** The theme stored in the shared cookie, or null. */
export function themeFromCookies(cookies: string): "light" | "dark" | null {
  const value = readCookie(cookies, THEME_COOKIE);
  return value === "light" || value === "dark" ? value : null;
}
