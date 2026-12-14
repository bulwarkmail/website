import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { ArrowRight, Check } from "@/components/icons";
import { LicenceCalculator } from "@/components/licence-calculator";
import { SupportSignupForm } from "@/components/support-signup-form";
import { TextSection } from "@/components/sections";
import { ICON } from "@/lib/icon";
import { pageMetadata } from "@/lib/og";
import {
  COMMUNITY,
  DISCOUNT,
  LTS,
  PLANS_PAGE,
  SPECIAL_TERMS_ABOVE,
  STANDARD,
  SUPPORT_ADDON,
  addonSizeLabel,
  formatEur,
  formatUsers,
  standardPrice,
  tierRange,
} from "@/lib/licensing-plans";

// =============================================================================
// The support plans, before they are on sale: what is planned, the planned
// prices and the sign-up for the start. Every name, price, limit and
// inclusion comes from lib/licensing-plans.ts.
//
// A licence is a support subscription. Nothing on this page may read as if a
// licence switched a feature on.
// =============================================================================

export const metadata: Metadata = pageMetadata({
  title: PLANS_PAGE.title,
  description: PLANS_PAGE.description,
  path: PLANS_PAGE.path,
});

const smallest = standardPrice(STANDARD.minUsers);

/** "4 requests a year up to 100 users, 12 up to 500, no fixed number above that". */
const includedRequests = SUPPORT_ADDON.tiers
  .map((t, i) => {
    const size = t.upTo === null ? "above that" : `up to ${formatUsers(t.upTo)}${i === 0 ? " users" : ""}`;
    if (t.requests === null) return `no fixed number ${size}`;
    return i === 0 ? `${t.requests} requests a year ${size}` : `${t.requests} ${size}`;
  })
  .join(", ");

type Plan = { name: string; price: string; unit: string; summary: string; includes: string[] };

const PLANS: Plan[] = [
  {
    name: COMMUNITY.name,
    price: `From ${formatEur(COMMUNITY.minMonthly)}`,
    unit: "per month incl. VAT, paid monthly or yearly. You choose the amount",
    summary: COMMUNITY.summary,
    includes: [...COMMUNITY.includes],
  },
  {
    name: STANDARD.name,
    price: `From ${smallest ? formatEur(smallest.total) : ""}`,
    unit: `per year, for at least ${formatUsers(STANDARD.minUsers)} active users`,
    summary: STANDARD.summary,
    includes: [...STANDARD.includes],
  },
  {
    name: SUPPORT_ADDON.name,
    price: `From ${formatEur(SUPPORT_ADDON.tiers[0].price)}`,
    unit: `per year, on top of ${STANDARD.name}`,
    summary: SUPPORT_ADDON.summary,
    includes: [
      `A first answer ${SUPPORT_ADDON.firstAnswer}`,
      `Included: ${includedRequests}`,
      "A request that turns out to be a bug in Bulwark doesn't count",
    ],
  },
];

export default function SupportPlansPage() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <main>
        <section className="bw-field bw-hero bw-hero-plain">
          <div className="bw-w">
            <div className="bw-hero-text">
              <h1 className="bw-h1">Support plans for Bulwark are on the way.</h1>
              <p className="bw-lead">
                Bulwark is free software and stays free software. We are planning support subscriptions next to it:
                early security notices, an LTS release line and answers to your support requests. Nothing is on sale
                yet. Sign up, tell us what you need, and we write to you when it starts.
              </p>
              <div className="bw-btns">
                <a href="#sign-up" className="bw-btn">
                  Sign up <ArrowRight size={16} {...ICON} />
                </a>
                <a href="#plans" className="bw-btn bw-btn-ghost">
                  Planned prices <ArrowRight size={16} {...ICON} />
                </a>
              </div>
            </div>
          </div>
        </section>

        <section id="plans" className="bw-sec">
          <div className="bw-w">
            <div className="bw-head">
              <h2 className="bw-h2">What we plan to offer.</h2>
              <p>
                Two plans and a support add-on. The prices are planned and can still change before sales open.
                Standard and the add-on are net and per year; Community includes VAT.
              </p>
            </div>
            <div className="bw-plans">
              {PLANS.map((plan) => (
                <div key={plan.name} className="bw-plan">
                  <h3 className="bw-h3">{plan.name}</h3>
                  <p className="bw-plan-price">
                    {plan.price}
                    <small>{plan.unit}</small>
                  </p>
                  <p className="bw-muted">{plan.summary}</p>
                  <ul className="bw-plan-list">
                    {plan.includes.map((item) => (
                      <li key={item}>
                        <Check size={18} {...ICON} />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <p className="bw-help" style={{ marginTop: 20, maxWidth: 720 }}>
              {DISCOUNT.who} get {DISCOUNT.percent} % off {STANDARD.name} and the support add-on. Above{" "}
              {formatUsers(SPECIAL_TERMS_ABOVE)} users, for hosters and email providers and for buying with a purchase order,
              special conditions are planned on request.
            </p>
          </div>
        </section>

        <section id="calculator" className="bw-sec bw-band">
          <div className="bw-w">
            <div className="bw-split bw-split-5-7">
              <div className="bw-stack" style={{ justifyItems: "stretch" }}>
                <h2 className="bw-h2">What {STANDARD.name} would cost for your users.</h2>
                <p className="bw-muted">
                  The price is graduated: each user is charged at the rate of the range their number falls in.
                </p>
                <div className="bw-table-wrap">
                  <table className="bw-table bw-table-num">
                    <thead>
                      <tr>
                        <th scope="col">Active users</th>
                        <th scope="col">Per user and year</th>
                      </tr>
                    </thead>
                    <tbody>
                      {STANDARD.tiers.map((t, i) => (
                        <tr key={i}>
                          <td>{tierRange(STANDARD.tiers, i)}</td>
                          <td>{formatEur(t.perUser, true)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="bw-table-wrap">
                  <table className="bw-table bw-table-num">
                    <thead>
                      <tr>
                        <th scope="col">Licence size</th>
                        <th scope="col">Support add-on per year</th>
                        <th scope="col">Requests a year</th>
                      </tr>
                    </thead>
                    <tbody>
                      {SUPPORT_ADDON.tiers.map((t, i) => (
                        <tr key={i}>
                          <td>{addonSizeLabel(t)}</td>
                          <td>{formatEur(t.price)}</td>
                          <td>{t.requests === null ? "No fixed number" : t.requests}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <LicenceCalculator />
            </div>
          </div>
        </section>

        <section id="sign-up" className="bw-sec">
          <div className="bw-w">
            <div className="bw-split bw-split-4-8">
              <div className="bw-head">
                <h2 className="bw-h2">Sign up for the start.</h2>
                <p>
                  Tell us how many users you have and what matters to you. What you write shapes the plans before
                  they go on sale.
                </p>
              </div>
              <SupportSignupForm />
            </div>
          </div>
        </section>

        <TextSection
          heading="The LTS line gets fixes and no feature changes."
          text={`One LTS line exists at a time. It stays on the features it started with and gets security fixes and fixes for serious bugs for ${LTS.supportMonths} months, with ${LTS.overlapMonths} months of overlap to move to the next line. The regular releases keep bringing features and fixes together, free as they are today.`}
          links={[{ label: "Security fixes and updates today", href: "/docs/deployment/security-updates" }]}
        />

        <TextSection
          heading="Without a licence, nothing changes."
          text={
            <>
              Every feature works without a licence, and nothing is switched off when one ends. Community support
              stays on GitHub and Discord, as it is today. Everything in the webmail today, and everything that goes
              into its core, stays under the AGPL. A licence records what you bought; the{" "}
              <Link href="/docs/guides/licensing" className="bw-link">
                licensing guide
              </Link>{" "}
              describes how one is installed.
            </>
          }
        />
      </main>
      <Footer />
    </div>
  );
}
