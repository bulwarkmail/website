import type { Metadata } from "next";
import Link from "@/components/site-link";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { ArrowRight } from "@/components/icons";
import { ICON } from "@/lib/icon";
import { AUDIENCE_PAGES } from "@/lib/site";
import { pageMetadata } from "@/lib/og";
import { PLANS_PAGE, SIGNUP_PATH } from "@/lib/licensing-plans";
import { EDITIONS_NOTE, FullEdition } from "@/components/edition-link";
import { FeatureRow, PageHero, TableSection, TextSection, TileSection } from "@/components/sections";

// =============================================================================
// For hosters and email providers: whoever runs one Bulwark for many
// customers, on the customers' domains or on domains of their own. Every
// claim is in docs/deployment/hosting-providers.md or the page a row links
// to; the table at the end says what each part needs.
// =============================================================================

const { title: TITLE, description: DESCRIPTION } = AUDIENCE_PAGES.hostingProviders;

const DOCS = "/docs/deployment/hosting-providers";

export const metadata: Metadata = pageMetadata({
  title: TITLE,
  description: DESCRIPTION,
  path: "/hosting-providers",
  image: { url: "/og-hosting-providers.png", width: 1200, height: 630, alt: "Bulwark for hosters and email providers" },
});

export default function HostingProvidersPage() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <main>
        <PageHero
          title="One webmail for every customer you host."
          lead="For hosters and email providers that run Stalwart: Bulwark is the browser client your customers open, whether you host their domains or sell mailboxes on your own. One installation serves all of them, under your name or theirs, and sends everyone to the server that holds their mail."
          primary={{ label: "Running Bulwark for customers", href: DOCS }}
          secondary={{ label: "Try the demo", href: "https://demo.bulwarkmail.org" }}
          shot={{ name: "login-branded", alt: "The login page with a customer's own name, logo and colours", url: "mail.meridianlabs.example" }}
        />

        <TextSection
          band
          heading="Free to offer, with no fee per mailbox."
          text="Bulwark is open source under AGPL-3.0, with no paid edition and no licence per user or per customer. You can offer it as part of your hosting or your mail plans, under your brand or your customers'. If you change the code, the AGPL asks you to offer your users the changed source. Bulwark keeps no copy of the mail: mailboxes, accounts and quotas stay in Stalwart."
        />

        <FeatureRow
          heading="Your name on it, or each customer's."
          text="Set your own name, logos, colours, imprint, privacy and forgot password links once, and every mailbox you sell opens under your brand. Branding also follows the web address Bulwark is opened on: point mail.customer-a.com at your Bulwark and that address shows the customer's name, logo and colours instead. A wildcard covers every subdomain of your domain."
          link={{ label: "Branding per web address", href: `${DOCS}#branding-per-web-address` }}
          shot={{ name: "admin-branding", alt: "The admin console's Branding page with an entry for one customer's web address" }}
        />
        <FeatureRow
          flip
          heading="The login page finds the customer's server."
          text="Customers spread over several Stalwart servers still share one login page. List the servers with the mail domains each one hosts, and Bulwark picks the server from the address people type. Each server can have its own identity provider."
          link={{ label: "One Bulwark, several Stalwart servers", href: `${DOCS}#one-bulwark-several-stalwart-servers` }}
          shot={{ name: "login-servers", alt: "The login page with a server menu listing the Stalwart servers" }}
        />
        <FeatureRow
          heading="Open a customer's mailbox from your panel."
          text="For support, your panel signs a link that is valid for at most five minutes and works once. Bulwark opens the mailbox through a Stalwart master account, without the customer's password, on an app password that ends after eight hours or at sign-out."
          link={{ label: "Master-user impersonation", href: "/docs/guides/impersonation" }}
          code={{
            code: [
              "BULWARK_JWT_AUTH_SECRET=<shared with your panel>",
              "BULWARK_STALWART_MASTER_USER=master@example.net",
              "BULWARK_STALWART_MASTER_PASSWORD=<its password>",
            ].join("\n"),
          }}
        />
        <FeatureRow
          flip
          heading="A policy per customer domain or per plan."
          text="Switch features off, lock settings and set defaults for one domain or one group without touching the others. A domain can be a customer, and a group can be the plan a mailbox was sold on. The Effective policy view shows what a single address gets and which rule decided it."
          link={{ label: "Domains and groups", href: "/docs/guides/organisation/domains-and-groups" }}
          shot={{ name: "admin-domains-effective", alt: "The Effective policy view of the admin console for one address" }}
        />
        <FeatureRow
          heading="As many replicas as the load needs."
          text="Give every replica the same Redis-protocol store, such as Valkey, and run them behind any load balancer. Admin changes reach every replica within seconds, and neither sticky sessions nor a shared volume are needed."
          link={{ label: "Running several instances", href: "/docs/deployment/multi-instance" }}
          code={{ code: ["REDIS_URL=redis://:password@valkey:6379/0", "SESSION_SECRET=<the same on every replica>"].join("\n") }}
        />

        <TextSection
          band
          heading="What stays in Stalwart."
          text="Stalwart holds the accounts, domains and quotas, so your provisioning keeps talking to Stalwart. Its own multi-tenancy, with tenants, tenant quotas and tenant administrators, needs a Stalwart Enterprise licence. Without one, run one Stalwart with many domains, or one Stalwart per customer picked by domain. Bulwark's admin console takes Stalwart superusers only, so customers' tenant administrators stay out of it."
          links={[{ label: "Stalwart's side", href: `${DOCS}#stalwarts-side` }]}
        />

        <TileSection
          heading="Also for hosters and email providers."
          compact
          tiles={[
            { title: "Inside your customer portal", text: "Bulwark in a frame of your portal, signed in through the same identity provider.", href: "/docs/guides/embedded-sso" },
            { title: "Sign-in with an access token", text: "An API token instead of a password on the login page.", href: `${DOCS}#sign-in-with-an-access-token` },
            { title: "No third-party traffic", text: "One switch ends every connection to the Bulwark project's services.", href: "/docs/guides/organisation/third-party-traffic" },
            { title: "Kubernetes", text: "Runs from the same image; a community Helm chart exists.", href: "/docs/deployment/kubernetes" },
            { title: "Monitoring", text: "Prometheus metrics, health checks and OpenTelemetry traces.", href: "/docs/deployment/monitoring" },
            { title: "Security and updates", text: "Published advisories, and attestations on every release since 1.12.0.", href: "/docs/deployment/security-updates" },
            { title: "Phone app", text: "The Bulwark app for Android and iPhone signs in to your Bulwark with a QR code.", href: "/docs/features/mobile" },
            { title: "Accessibility", text: "What the BFSG asks of mail offered to consumers, and a statement template.", href: "/docs/legal/accessibility" },
          ]}
        />

        <TableSection
          heading="What each part needs."
          text={EDITIONS_NOTE}
          columns={["Feature", "Needs"]}
          rows={[
            ["Servers picked by mail domain", "Nothing extra. In Lite, the same server list in config.json."],
            ["Branding per web address", <>A web address per customer with a certificate, and <FullEdition /></>],
            ["Opening a mailbox from your panel", <>A Stalwart account with the Impersonate permission, and <FullEdition /></>],
            ["A policy per domain or group", "Nothing extra. In Lite, a policy.json file you write."],
            ["Your own branding", "Nothing extra. In Lite, the branding keys in config.json."],
            ["Embedding in your portal", <>An OpenID Connect provider your portal also uses, HTTPS, and <FullEdition /></>],
            ["Several replicas", <>A Redis-protocol store such as Valkey, and <FullEdition /></>],
            ["Tenants, tenant quotas and tenant administrators", "A Stalwart Enterprise licence. They are Stalwart's, not Bulwark's."],
          ]}
        />

        <section id="support" className="bw-sec bw-field">
          <div className="bw-w">
            <div className="bw-stack" style={{ maxWidth: 720 }}>
              <h2 className="bw-h2">Support plans are on the way.</h2>
              <p>
                We are planning support subscriptions with early security notices, an LTS release line and answers to
                support requests, with terms for hosters and email providers on request. The{" "}
                <Link href={PLANS_PAGE.path}>support plans</Link> page has the planned prices and a free reminder
                for the start.
              </p>
              <div className="bw-btns" style={{ marginTop: 8 }}>
                <Link href={SIGNUP_PATH} className="bw-btn">
                  Get a free reminder <ArrowRight size={16} {...ICON} />
                </Link>
              </div>
            </div>
          </div>
        </section>

        <TileSection
          heading="Start here."
          columns={3}
          tiles={[
            { title: "Running Bulwark for customers", text: "Servers by domain, branding per address, and what replicas need.", href: DOCS },
            { title: "Master-user impersonation", text: "The token your panel signs and the checks Bulwark makes.", href: "/docs/guides/impersonation" },
            { title: "Running several instances", text: "Compose and Kubernetes setups with a shared store.", href: "/docs/deployment/multi-instance" },
            { title: "Embedded SSO", text: "The settings and the messages between Bulwark and your portal.", href: "/docs/guides/embedded-sso" },
            { title: "Environment reference", text: "Every variable, with its default.", href: "/docs/getting-started/configuration/environment-reference" },
            { title: "For organisations", text: "Single sign-on, signatures and what else an organisation gets.", href: "/organisations" },
          ]}
        />
      </main>
      <Footer />
    </div>
  );
}
