"use client";

import { useState } from "react";
import NextLink from "next/link";
import {
  ACTIVE_USER_DAYS,
  DISCOUNT,
  MAX_USERS,
  SIGNUP_PATH,
  SPECIAL_TERMS_ABOVE,
  STANDARD,
  SUPPORT_ADDON,
  addonSizeLabel,
  addonTier,
  discounted,
  formatEur,
  formatUsers,
  standardPrice,
} from "@/lib/licensing-plans";

// =============================================================================
// The calculator on /support: enter a number of active users, see what
// Standard is planned to cost a year, with and without the support add-on.
// Every number comes from lib/licensing-plans.ts.
// =============================================================================

const START_USERS = 250;

export function LicenceCalculator() {
  const [input, setInput] = useState(String(START_USERS));
  const [reduced, setReduced] = useState(false);

  const users = /^\d{1,9}$/.test(input.trim()) ? Number(input.trim()) : null;
  const price = users === null || users < 1 ? null : standardPrice(users);
  const addon = users === null || users < 1 ? null : addonTier(users);
  const tooMany = users !== null && users > MAX_USERS;
  const large = users !== null && users > SPECIAL_TERMS_ABOVE && !tooMany;
  const net = (amount: number) => (reduced ? discounted(amount) : amount);

  return (
    <div className="bw-calc">
      <div className="bw-form-field bw-calc-users">
        <label className="bw-label" htmlFor="calc-users">
          Active users
        </label>
        <input
          id="calc-users"
          className="bw-input"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          aria-describedby="calc-users-help"
          aria-invalid={users === null || users < 1 || undefined}
        />
      </div>
      <p className="bw-help" id="calc-users-help" style={{ marginTop: -16 }}>
        Accounts that signed in to the webmail in the last {ACTIVE_USER_DAYS} days. A Standard licence covers at least{" "}
        {formatUsers(STANDARD.minUsers)} users.
      </p>
      <label className="bw-check">
        <input type="checkbox" checked={reduced} onChange={(e) => setReduced(e.target.checked)} />
        <span>
          Non-profit, education or school ({DISCOUNT.percent} % off)
        </span>
      </label>

      <div aria-live="polite">
        {tooMany ? (
          <p>
            For more than {formatUsers(MAX_USERS)} users,{" "}
            <NextLink href={SIGNUP_PATH} className="bw-link">
              tell us what you need
            </NextLink>
            .
          </p>
        ) : price && addon ? (
          <dl className="bw-deflist">
            <div>
              <dt>{STANDARD.name}</dt>
              <dd>
                {formatEur(net(price.total))} a year
                <small>
                  {price.lines.map((l) => `${formatUsers(l.users)} × ${formatEur(l.perUser, true)}`).join(" + ")}
                  {price.users !== users ? `, the price for ${formatUsers(price.users)} users` : ""}
                  {reduced ? `, less ${DISCOUNT.percent} %` : ""}
                </small>
              </dd>
            </div>
            <div>
              <dt>{SUPPORT_ADDON.name}</dt>
              <dd>
                {formatEur(net(addon.price))} a year
                <small>
                  {addonSizeLabel(addon)},{" "}
                  {addon.requests === null
                    ? "no fixed number of requests"
                    : `${addon.requests} requests a year included`}
                </small>
              </dd>
            </div>
            <div className="bw-calc-total">
              <dt>{STANDARD.name} with the add-on</dt>
              <dd>{formatEur(net(price.total) + net(addon.price))} a year</dd>
            </div>
          </dl>
        ) : (
          <p className="bw-muted">Enter a number of users.</p>
        )}
        {large ? (
          <p>
            For more than {formatUsers(SPECIAL_TERMS_ABOVE)} users, special conditions are planned on request.{" "}
            <NextLink href={SIGNUP_PATH} className="bw-link">
              Tell us what you need
            </NextLink>
            .
          </p>
        ) : null}
      </div>
      <p className="bw-help">Planned prices per year, net.</p>
    </div>
  );
}
