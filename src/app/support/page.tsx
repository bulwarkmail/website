import type { Metadata } from "next";
import Link from "@/components/site-link";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Check, Plus } from "@/components/icons";
import { LicenceCalculator } from "@/components/licence-calculator";
import { SupportSignupForm } from "@/components/support-signup-form";
import { TextSection } from "@/components/sections";
import { ICON } from "@/lib/icon";
import { pageMetadata } from "@/lib/og";
import { CONTACT_EMAIL } from "@/lib/site";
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
// The support plans, before they are on sale: the free reminder first, then
// what is planned and the planned prices. Every name, price, limit and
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
            <div id="sign-up" className="bw-hero-text">
              <h1 className="bw-h1">Get a reminder when support plans start.</h1>
              <p className="bw-lead">
                The reminder is free, and you don&apos;t have to buy anything. Bulwark stays free software, with or
                without a plan.
              </p>
              <SupportSignupForm />
            </div>
          </div>
        </section>

        <section id="plans" className="bw-sec">
          <div className="bw-w">
            <div className="bw-head">
              <h2 className="bw-h2">What we plan to offer.</h2>
              <p>
                Nothing is on sale yet, and prices can still change. {STANDARD.name} and the add-on are net per year.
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
              {DISCOUNT.who} get {DISCOUNT.percent} % off {STANDARD.name} and the add-on. Hosters, more than{" "}
              {formatUsers(SPECIAL_TERMS_ABOVE)} users or a purchase order: write to{" "}
              <a href={`mailto:${CONTACT_EMAIL}`} className="bw-link">
                {CONTACT_EMAIL}
              </a>
              .
            </p>
          </div>
        </section>

        <section id="calculator" className="bw-sec bw-band">
          <div className="bw-w">
            <div className="bw-split bw-split-5-7">
              <div className="bw-stack" style={{ justifyItems: "stretch" }}>
                <h2 className="bw-h2">What would it cost for you?</h2>
                <div className="bw-faq">
                  <details>
                    <summary>
                      All prices
                      <Plus size={18} {...ICON} />
                    </summary>
                    <div className="bw-stack bw-price-tables">
                      <p>Each user is charged at the rate of the range their number falls in.</p>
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
                  </details>
                </div>
              </div>
              <LicenceCalculator />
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
