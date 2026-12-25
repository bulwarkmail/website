"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { usePagePath } from "@/components/use-page-path";
import { useMenu } from "@/components/use-menu";
import {
  accountFromCookies,
  accountMenu,
  avatarUrl,
  firstName,
  initials,
  signInUrl,
  type BulwarkAccount,
} from "@/lib/bw-account";
import { siteUrl } from "@/lib/site";

const noSubscribe = () => () => {};

/**
 * The Bulwark account named by the bw_account hint cookie. The server and the
 * first client render have no account, so the header renders signed out and
 * switches after hydration without a mismatch.
 */
export function useBulwarkAccount(): BulwarkAccount | null {
  const cookies = useSyncExternalStore(
    noSubscribe,
    () => document.cookie,
    () => ""
  );
  return useMemo(() => accountFromCookies(cookies), [cookies]);
}

/** The GitHub picture when the account has GitHub linked, the initials otherwise or when it fails to load. */
function AccountAvatar({ account }: { account: BulwarkAccount }) {
  const src = avatarUrl(account);
  const [failed, setFailed] = useState<string | null>(null);
  return (
    <span className="bw-acct-av" aria-hidden="true">
      {src && failed !== src ? (
        // A 24px picture from GitHub; next/image would route it through the site's optimiser.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" width={24} height={24} referrerPolicy="no-referrer" onError={() => setFailed(src)} />
      ) : (
        initials(account.name)
      )}
    </span>
  );
}

/** The absolute URL of this page, for the portal to come back to. */
function useHere(): string {
  const path = usePagePath();
  return useSyncExternalStore(
    noSubscribe,
    () => window.location.href,
    () => siteUrl(path)
  );
}

/**
 * The account control on the right of the nav: "Sign in" when nobody is
 * signed in, otherwise the initials and first name with the account menu.
 * The layout's pre-paint script marks <html data-bw-account> when the cookie
 * holds an account, so globals.css can reserve the button's width before
 * hydration.
 */
export function AccountControl({ className }: { className?: string }) {
  const account = useBulwarkAccount();
  const here = useHere();
  const { open, close, wrapRef, buttonProps, menuProps } = useMenu();

  const slot = ["bw-acct", className].filter(Boolean).join(" ");

  if (!account) {
    return (
      <div className={slot}>
        <a href={signInUrl(here)} className="bw-btn bw-btn-ghost bw-btn-sm bw-acct-out">
          Sign in
        </a>
      </div>
    );
  }

  return (
    <div className={slot} ref={wrapRef}>
      <button
        {...buttonProps}
        className="bw-btn bw-btn-ghost bw-btn-sm bw-acct-btn"
        aria-label={`Account: ${account.name}`}
      >
        <AccountAvatar account={account} />
        <span className="bw-acct-first" aria-hidden="true">
          {firstName(account.name)}
        </span>
      </button>
      {open ? (
        <div {...menuProps} className="bw-menu bw-acct-menu" aria-label="Account">
          <p className="bw-acct-who" role="none">
            Signed in as <span>{account.name}</span>
          </p>
          {accountMenu(here).map((entry) => (
            <a key={entry.label} href={entry.href} role="menuitem" tabIndex={-1} onClick={close}>
              {entry.label}
            </a>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** The same control as plain rows, for the phone menu. */
export function AccountRows({ onChoose }: { onChoose?: () => void }) {
  const account = useBulwarkAccount();
  const here = useHere();
  if (!account) {
    return (
      <a href={signInUrl(here)} onClick={onChoose}>
        Sign in
      </a>
    );
  }
  return (
    <>
      <p className="bw-acct-rowwho">
        Signed in as <span>{account.name}</span>
      </p>
      {accountMenu(here).map((entry) => (
        <a key={entry.label} href={entry.href} onClick={onChoose}>
          {entry.label}
        </a>
      ))}
    </>
  );
}
