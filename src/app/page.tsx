import { ArrowRight, ArrowUpRight, Calendar, Check, Code2, Contact, Folder, Globe, Mail, MapPin, Minus, Plus, Zap } from "@/components/icons";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import Link from "@/components/site-link";
import { InstallChoice } from "@/components/install-choice";
import { DockerSteps, ImapSteps, InstallerSteps, LiteSteps } from "@/components/install-steps";
import { Shot, Tile } from "@/components/ui";
import { FeatureRow, TableSection, TileSection } from "@/components/sections";
import { ICON } from "@/lib/icon";
import { BULWARK_FOR_OLDER_STALWART, STALWART_MIN, STALWART_UPGRADE_PATH } from "@/lib/version";
import { JsonLd } from "@/components/json-ld";
import { ORGANIZATION, ORGANIZATION_ID, SOFTWARE_ID, WEBSITE } from "@/lib/structured-data";
import { ANDROID_RELEASES, TESTFLIGHT_URL } from "@/lib/site";

// =============================================================================
// Landing page, "Flat fields".
//
// Nav and hero share one flat field, the screenshot leaves it at the right
// edge of the page, and the field returns once for install. Every section is
// a heading plus at most one paragraph; no section has a label above it.
//
// One page for both ways to run Bulwark. Where Bulwark and Bulwark Lite
// differ, the text says so.
// =============================================================================

const GITHUB = "https://github.com/bulwarkmail/webmail";
const GITHUB_API = "https://api.github.com/repos/bulwarkmail/webmail";

// Fallbacks for when the live lookups below fail. Refresh them with each
// release: `ls locales | wc -l` in the webmail checkout.
const FALLBACK = { instances: 6457, langs: 34, version: "1.25.1" };

// The latest published release, not main's VERSION file, so the JSON-LD
// never names a version that hasn't shipped.
async function fetchLatestVersion(): Promise<string> {
  try {
    const res = await fetch(`${GITHUB_API}/releases/latest`, {
      headers: { Accept: "application/vnd.github+json" },
      next: { revalidate: 3600 },
    });
    if (res.ok) {
      const data = (await res.json()) as { tag_name?: string };
      if (typeof data.tag_name === "string") return data.tag_name.replace(/^v/, "");
    }
  } catch {
    // fall through
  }
  return FALLBACK.version;
}

// Counts entries under /locales at the latest release tag, not on main, so a
// language that hasn't shipped yet isn't counted. Each entry is one translated
// language (whether it's a JSON file or a per-locale directory).
async function fetchLocaleCount(tag: string): Promise<number | null> {
  try {
    const res = await fetch(`${GITHUB_API}/contents/locales?ref=${encodeURIComponent(tag)}`, {
      headers: { Accept: "application/vnd.github+json" },
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Array<{ name: string; type: string }>;
    if (!Array.isArray(data)) return null;
    return data.filter((e) => e.name !== "." && !e.name.startsWith(".")).length;
  } catch {
    // fall through
  }
  return null;
}

// Panel 5 of the public adoption dashboard: "Total instances ever seen", i.e.
// every instance that has ever reported a heartbeat, not just the active ones.
async function fetchBulwarkInstances(): Promise<number | null> {
  try {
    const res = await fetch(
      "https://grafana.external.bulwarkmail.org/api/public/dashboards/e8d712a9a7f44b399eb72a90fe36eb80/panels/5/query",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
        next: { revalidate: 3600 },
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      results?: { A?: { frames?: { data?: { values?: number[][] } }[] } };
    };
    const value = data.results?.A?.frames?.[0]?.data?.values?.[0]?.[0];
    if (typeof value === "number") return value;
  } catch {
    // fall through
  }
  return null;
}

// -----------------------------------------------------------------------------
// SECTION: Hero - on the field, the screenshot leaves it at the right page edge
// -----------------------------------------------------------------------------
function HeroSection() {
  return (
    <section className="bw-field bw-hero">
      <div className="bw-w">
        <div className="bw-hero-in">
          <div className="bw-hero-text">
            <h1 className="bw-h1">Webmail for Stalwart Mail Server.</h1>
            <p className="bw-lead">
              Bulwark puts mail, calendar, contacts and files in one browser client that talks JMAP to your own server,
              for a household, a small team or a whole organisation.
            </p>
            <div className="bw-btns">
              <Link href="/#install" className="bw-btn">
                Get started <ArrowRight size={16} {...ICON} />
              </Link>
              <a href="https://demo.bulwarkmail.org" target="_blank" rel="noopener noreferrer" className="bw-btn bw-btn-ghost">
                Try the demo <ArrowUpRight size={16} {...ICON} />
              </a>
            </div>
            <Link href="/docs/imap-proxy" className="bw-tlink">
              I have an IMAP server <ArrowRight size={16} {...ICON} />
            </Link>
          </div>
          <Shot
            name="inbox"
            alt="The Bulwark inbox with a conversation open in the reading pane"
            className="bw-hero-shot"
            sizes="(max-width: 900px) 120vw, 60vw"
            window
            priority
          />
        </div>
      </div>
    </section>
  );
}

// -----------------------------------------------------------------------------
// SECTION: Sponsors - one quiet bar under the hero. Logos are masks filled
// with the text colour, so every brand reads the same in both themes.
// -----------------------------------------------------------------------------
type Sponsor = {
  name: string;
  href: string;
  /** Logo path under /public. Rendered through a CSS mask, so only its alpha matters. */
  logo: string;
  /** Logo width divided by its height. */
  ratio: number;
  /** Rendered height in px. One-line wordmarks sit around 26, two-line ones need more to stay legible. */
  height: number;
};

// neodesk.svg is NeoDesk's one-colour logo: the overlap of square and circle is cut out,
// because a mask would otherwise fill the mark as one shape.
const SPONSORS: Sponsor[] = [
  { name: "Monarobase", href: "https://monarobase.net", logo: "/logos/monarobase.svg", ratio: 483 / 79, height: 26 },
  { name: "Superspace", href: "https://superspace.nl", logo: "/logos/superspace.svg", ratio: 255 / 42.5, height: 26 },
  { name: "RBM Systems", href: "https://rbm.systems", logo: "/logos/rbmsys.svg", ratio: 124 / 31.48, height: 30 },
  { name: "NeoDesk", href: "https://neode.sk", logo: "/logos/neodesk.svg", ratio: 561.96 / 132.92, height: 30 },
];

function SponsorsSection() {
  return (
    <section className="bw-band bw-sponsors" aria-label="Sponsors">
      <div className="bw-w">
        <div className="bw-sponsors-in">
          <span className="bw-sponsors-label">Sponsored by</span>
          {SPONSORS.map(({ name, href, logo, ratio, height }) => (
            <a
              key={href}
              href={href}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className="bw-sponsor"
            >
              <span
                className="bw-sponsor-logo"
                aria-hidden="true"
                style={{ "--logo": `url(${logo})`, "--ratio": ratio, "--h": `${height}px` } as React.CSSProperties}
              />
              <span className="sr-only">{name}</span>
            </a>
          ))}
          <a
            href="https://github.com/sponsors/bulwarkmail"
            target="_blank"
            rel="noopener noreferrer"
            className="bw-link bw-sponsors-cta"
          >
            Become a sponsor <ArrowUpRight size={14} {...ICON} />
          </a>
        </div>
      </div>
    </section>
  );
}

// -----------------------------------------------------------------------------
// SECTION: Fact row
// -----------------------------------------------------------------------------
function FactsSection({ langs }: { langs: number }) {
  const facts = [
    { icon: Code2, title: "Open source", text: "AGPL-3.0, developed in public on GitHub." },
    { icon: Zap, title: "Built on JMAP", text: "Stalwart pushes each change, and the client fetches only the difference." },
    { icon: Globe, title: `${langs} languages`, text: "Including German, French and Spanish, and Arabic, Hebrew and Persian right to left." },
    { icon: MapPin, title: "Built in the EU", text: "Written and maintained in the EU." },
  ];
  return (
    <section className="bw-sec-tight">
      <div className="bw-w">
        <h2 className="sr-only">Bulwark at a glance</h2>
        <div className="bw-facts">
          {facts.map(({ icon: Icon, title, text }) => (
            <div key={title}>
              <Icon size={24} {...ICON} />
              <h3 className="bw-h3">{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// -----------------------------------------------------------------------------
// SECTION: The four apps
// -----------------------------------------------------------------------------
function AppsSection() {
  return (
    <section id="features" className="bw-sec">
      <div className="bw-w">
        <div className="bw-head">
          <h2 className="bw-h2">What the four apps do.</h2>
        </div>
        <div className="bw-tiles">
          <Tile
            href="/docs/features/email"
            icon={Mail}
            title="Mail"
            text="Threaded conversations, a unified inbox, Sieve filters and scheduled send."
          />
          <Tile
            href="/docs/features/calendar"
            icon={Calendar}
            title="Calendar"
            text="Month, week, day and agenda views with invitations and free/busy."
          />
          <Tile
            href="/docs/features/contacts"
            icon={Contact}
            title="Contacts"
            text="Several address books, groups, and vCard import and export."
          />
          <Tile
            href="/docs/features/files"
            icon={Folder}
            title="Files"
            text="Stalwart's file storage with previews and sharing, and office editing with Collabora or ONLYOFFICE."
          />
        </div>
      </div>
    </section>
  );
}

// -----------------------------------------------------------------------------
// SECTION: Two ways to run it
// -----------------------------------------------------------------------------

// Verified against scripts/lite/lib.mjs, lib/auth/lite-oauth.ts and the IS_LITE
// gates in the webmail checkout (1.19.1). If a row here can't be traced to one
// of those, take it out.
const EDITION_ROWS: [string, boolean | string, boolean | string][] = [
  ["Mail, calendar, contacts and files", true, true],
  ["Several accounts at once", true, true],
  ["Sign-in with a password and TOTP", true, true],
  ["Single sign-on (OAuth, OpenID Connect)", true, "Only when Stalwart serves Lite"],
  ["Policies, locks and organisation signatures", true, "From a policy.json file"],
  ["Admin console and setup wizard", true, false],
  ["Plugins, such as S/MIME", true, false],
  ["Settings that follow you between devices", true, false],
  ["Office document editing", true, false],
  ["Web push notifications", true, false],
  ["Runs on", "Docker or Node.js, amd64 and arm64", "Any static web host, a small nginx container, or Stalwart"],
];

function YesNo({ value }: { value: boolean | string }) {
  if (typeof value === "string") return <>{value}</>;
  return value ? (
    <span className="bw-yn bw-yn-yes">
      <Check size={16} {...ICON} /> Yes
    </span>
  ) : (
    <span className="bw-yn bw-yn-no">
      <Minus size={16} {...ICON} /> No
    </span>
  );
}

function EditionsSection() {
  return (
    <section className="bw-sec">
      <div className="bw-w">
        <div className="bw-split bw-split-4-8">
          <div className="bw-head">
            <h2 className="bw-h2">Run it as a container, or as static files.</h2>
            <p>
              Bulwark runs as a Node.js container with an admin console. Bulwark Lite is the same client built as
              static files, for any web host or for Stalwart to serve itself. Lite leaves out the admin console,
              plugins, office editing and web push.
            </p>
            <Link href="/docs/getting-started/editions" className="bw-tlink">
              Compare the two <ArrowRight size={16} {...ICON} />
            </Link>
            <Link href="/choose" className="bw-tlink">
              Take the one-minute quiz <ArrowRight size={16} {...ICON} />
            </Link>
          </div>
          <div className="bw-table-wrap">
            <table className="bw-table bw-table-compare">
              <thead>
                <tr>
                  <th scope="col">Feature</th>
                  <th scope="col">Bulwark</th>
                  <th scope="col">Bulwark Lite</th>
                </tr>
              </thead>
              <tbody>
                {EDITION_ROWS.map(([feature, full, lite]) => (
                  <tr key={feature}>
                    <td>{feature}</td>
                    <td>
                      <YesNo value={full} />
                    </td>
                    <td>
                      <YesNo value={lite} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}

// -----------------------------------------------------------------------------
// SECTION: Install - the field returns once. Three numbered steps for each way
// to install; the choice between them lives inside this section only.
// -----------------------------------------------------------------------------
function InstallSection() {
  return (
    <section id="install" className="bw-sec bw-field">
      <div className="bw-w">
        <div className="bw-split bw-split-5-7">
          <div className="bw-stack">
            <h2 className="bw-h2">Install Bulwark in three steps.</h2>
            <p>You need a mail server: Stalwart, or another one with IMAP. It keeps your mail, and Bulwark reads it there.</p>
          </div>
          <InstallChoice
            label="Your mail server"
            choices={[
              {
                id: "stalwart",
                label: "I have Stalwart",
                panel: (
                  <InstallChoice
                    label="How to install"
                    choices={[
                      { id: "installer", label: "On a server", panel: <InstallerSteps /> },
                      { id: "docker", label: "With Docker", panel: <DockerSteps /> },
                      { id: "static", label: "As static files", panel: <LiteSteps /> },
                    ]}
                  />
                ),
              },
              { id: "imap", label: "I have an IMAP server", panel: <ImapSteps /> },
            ]}
          />
        </div>
      </div>
    </section>
  );
}

// -----------------------------------------------------------------------------
// SECTION: Other projects
// -----------------------------------------------------------------------------
function ProjectsSection() {
  return (
    <section className="bw-sec">
      <div className="bw-w">
        <div className="bw-head">
          <h2 className="bw-h2">More from the Bulwark project.</h2>
        </div>
        <div className="bw-tiles">
          <Tile
            href="https://github.com/bulwarkmail/native"
            title="Bulwark Mobile"
            text="Mail, calendar, contacts and files on Android and iOS, as a beta."
          />
          <Tile
            href="/docs/imap-proxy"
            title="Legacy Proxy"
            text="Connects Bulwark to IMAP servers such as Dovecot: mail, filters, out-of-office replies, contacts and calendars."
          />
          <Tile
            href="https://github.com/bulwarkmail/homeassistant-jmap"
            title="Home Assistant"
            text="Unread counts, automations on new mail, and sending mail from Home Assistant. Pre-1.0."
          />
          <Tile
            href="https://extensions.bulwarkmail.org/"
            title="Extensions"
            text="Plugins and themes, installed from the admin console."
          />
        </div>
      </div>
    </section>
  );
}

// -----------------------------------------------------------------------------
// SECTION: Open source - heading, one paragraph and the two buttons. The
// sponsors themselves are in the bar under the hero.
// -----------------------------------------------------------------------------
function OpenSourceSection({ instances }: { instances: number }) {
  return (
    <section className="bw-sec bw-band">
      <div className="bw-w">
        <div className="bw-stack" style={{ maxWidth: 720 }}>
          <h2 className="bw-h2">Bulwark is open source under AGPL-3.0.</h2>
          <p className="bw-muted">
            The code, the issue tracker, the release notes and the security advisories are public. Usage stats are
            off by default; an admin can turn on an anonymous report. So far{" "}
            <a
              href="https://grafana.external.bulwarkmail.org"
              target="_blank"
              rel="noopener noreferrer"
              className="bw-link"
            >
              {instances.toLocaleString("en-US")} instances
            </a>{" "}
            have sent it at least once. That counts every install that ever reported, not the ones running today,
            and installs with the report off aren&apos;t counted at all. Sponsors pay for the work.
          </p>
          <div className="bw-btns" style={{ marginTop: 8 }}>
            <a href={GITHUB} target="_blank" rel="noopener noreferrer" className="bw-btn">
              View source on GitHub <ArrowUpRight size={16} {...ICON} />
            </a>
            <a
              href="https://github.com/sponsors/bulwarkmail"
              target="_blank"
              rel="noopener noreferrer"
              className="bw-btn bw-btn-ghost"
            >
              Become a sponsor <ArrowUpRight size={16} {...ICON} />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

// -----------------------------------------------------------------------------
// SECTION: FAQ
// -----------------------------------------------------------------------------
type Faq = { q: string; a: React.ReactNode };

const FAQS: Faq[] = [
  {
    q: "Is Bulwark the mail server?",
    a: "Bulwark is the client. Stalwart is the mail server: it holds the messages, speaks SMTP, and owns the accounts and the spam filtering. Install Stalwart first, then point Bulwark at it. If you already have another mail server, Bulwark can use it over IMAP.",
  },
  {
    q: "Who is Bulwark for?",
    a: (
      <>
        Anyone who runs a mail server, Stalwart above all: one person or a family at home, a small business with a shared mailbox, an IT
        department with an identity provider and many domains, or a hoster or email provider with many customers. The pages
        for{" "}
        <Link href="/hosting-providers" className="bw-link">
          hosters and email providers
        </Link>
        ,{" "}
        <Link href="/organisations" className="bw-link">
          organisations
        </Link>
        ,{" "}
        <Link href="/small-business" className="bw-link">
          small businesses
        </Link>{" "}
        and{" "}
        <Link href="/homelab" className="bw-link">
          homelab
        </Link>{" "}
        show what each one gets.
      </>
    ),
  },
  {
    q: "Why JMAP?",
    a: "JMAP moves threading, search and change tracking to the server and returns only what changed. The inbox updates by push, and marking twenty messages as read is one request.",
  },
  {
    q: "Bulwark or Bulwark Lite?",
    a: "Choose Lite if you want static files and your users sign in with a password, or with Stalwart's own sign-in when Stalwart serves Lite. Choose Bulwark for single sign-on without Stalwart serving the client, plugins, settings sync, office editing or the admin console. Both build from the same code, and Stalwart keeps the mail either way, so you can switch later. Bulwark's admin settings and synced settings don't carry over to Lite.",
  },
  {
    q: "Does it work with a Stalwart server I already run?",
    a: (
      <>
        Yes, if it runs Stalwart {STALWART_MIN} or newer. Point Bulwark at the JMAP endpoint and sign in with the accounts
        you have. Nothing migrates, and Stalwart stays the source of truth. On an older server, use Bulwark{" "}
        {BULWARK_FOR_OLDER_STALWART} until the server runs {STALWART_MIN} or newer. The{" "}
        <Link href={STALWART_UPGRADE_PATH} className="bw-link">
          upgrade guide
        </Link>{" "}
        has the steps.
      </>
    ),
  },
  {
    q: "Does it work with Dovecot, mailcow or my hosting provider?",
    a: (
      <>
        With an extra piece, yes. Bulwark&apos;s Legacy Proxy runs next to it and translates to IMAP and SMTP; one Compose
        file starts both. Mail, folders and search work with any IMAP server. Filters, contacts and calendars need
        ManageSieve, CardDAV and CalDAV on it. There are no files and no single sign-on. It is tested with Dovecot, not
        with a real mailcow or a real provider yet.{" "}
        <Link href="/docs/imap-proxy" className="bw-link">
          Use Bulwark with an IMAP server
        </Link>{" "}
        has the steps.
      </>
    ),
  },
  {
    q: "What does it cost?",
    a: (
      <>
        Nothing. Bulwark is open source under AGPL-3.0 and there is no paid edition. If you change the code and let
        people use your version over a network, the AGPL asks you to offer them your changed source; the{" "}
        <code className="bw-icode">SOURCE_CODE_URL</code> setting points Settings &gt; About at it. Support
        subscriptions are planned, and they will never unlock a feature: the{" "}
        <Link href="/support" className="bw-link">
          support plans
        </Link>{" "}
        page has the planned prices and a free reminder.
      </>
    ),
  },
  {
    q: "What does deployment look like?",
    a: "A one-line installer for a Debian or Ubuntu server, which sets up HTTPS and automatic updates, one container next to Stalwart, behind the reverse proxy you already use, or Bulwark Lite as a folder on any web host. There are examples for Caddy, Traefik and nginx, a Compose file for Stalwart and Bulwark together, standalone builds on every release for installs without Docker, and the Lite zip.",
  },
  {
    q: "How do security fixes reach me?",
    a: (
      <>
        Fixes ship as new releases, and the project publishes{" "}
        <a
          href="https://github.com/bulwarkmail/webmail/security/advisories"
          target="_blank"
          rel="noopener noreferrer"
          className="bw-link"
        >
          security advisories
        </a>{" "}
        for the vulnerabilities it fixes. Bulwark (not Lite) checks for a new release every hour and shows it on the login page
        and in the admin console. Every release file has a <code className="bw-icode">.sha256</code> file, and since 1.12.0
        every image and download has a build attestation you can check with{" "}
        <code className="bw-icode">gh attestation verify</code> (it needs a GitHub login).{" "}
        <Link href="/docs/deployment/security-updates" className="bw-link">
          Security fixes and updates
        </Link>{" "}
        has the details.
      </>
    ),
  },
  {
    q: "Why does Lite need a CORS setting on the mail server?",
    a: "In Lite the browser talks to Stalwart directly, from your web host's address, and browsers only allow that when the mail server says so. Turn on the Permissive CORS policy, under Settings > Network > HTTP > Security in Stalwart's web admin. When Stalwart serves Lite itself, the address is the same and nothing needs changing.",
  },
  {
    q: "Is there a phone app?",
    a: (
      <>
        Bulwark Mobile is a beta for Android and iOS: the Android app comes from{" "}
        <a href={ANDROID_RELEASES} target="_blank" rel="noopener noreferrer" className="bw-link">
          GitHub releases
        </a>
        , the iPhone app from{" "}
        <a href={TESTFLIGHT_URL} target="_blank" rel="noopener noreferrer" className="bw-link">
          TestFlight
        </a>
        . In a phone&apos;s browser the webmail itself works too, and over HTTPS it installs as an app.{" "}
        <Link href="/docs/features/mobile" className="bw-link">
          Mobile apps and push
        </Link>{" "}
        has the links.
      </>
    ),
  },
  {
    q: "What does my server need?",
    a: (
      <>
        Stalwart {STALWART_MIN} or newer, and for the container Docker on amd64 or arm64. For an older Stalwart, use
        Bulwark {BULWARK_FOR_OLDER_STALWART} and see the{" "}
        <Link href={STALWART_UPGRADE_PATH} className="bw-link">
          upgrade guide
        </Link>
        . On the project&apos;s test VM the
        container used about 70 MiB of memory at idle, signed out;{" "}
        <Link href="/docs/deployment/requirements" className="bw-link">
          Requirements
        </Link>{" "}
        has the method. Lite needs only a web host.
      </>
    ),
  },
  {
    q: "Can I try it first?",
    a: (
      <>
        Yes.{" "}
        <a href="https://demo.bulwarkmail.org" target="_blank" rel="noopener noreferrer" className="bw-link">
          demo.bulwarkmail.org
        </a>{" "}
        runs the client on sample data with no mail server behind it. Press Launch demo and click through mail,
        calendar, contacts and files; nothing is saved or sent, and a reload starts over.
      </>
    ),
  },
];

function FaqSection() {
  return (
    <section id="faq" className="bw-sec">
      <div className="bw-w">
        <div className="bw-split bw-split-4-8">
          <h2 className="bw-h2">Questions about running Bulwark</h2>
          <div className="bw-faq">
            {FAQS.map((f, i) => {
              const open = i === 0;
              return (
                <details key={f.q} open={open}>
                  <summary>
                    {f.q}
                    <Plus size={18} {...ICON} />
                  </summary>
                  <p>{f.a}</p>
                </details>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

// =============================================================================
// PAGE
// =============================================================================

export default async function Home() {
  const [version, instances] = await Promise.all([fetchLatestVersion(), fetchBulwarkInstances()]);
  const langs = await fetchLocaleCount(version);

  const software = {
    "@type": "SoftwareApplication",
    "@id": SOFTWARE_ID,
    name: "Bulwark Webmail",
    applicationCategory: "CommunicationApplication",
    operatingSystem: "Web, Docker, Linux",
    description:
      "A self-hosted webmail client for Stalwart Mail Server: mail, calendar, contacts and files in one browser interface, running on your own hardware.",
    url: "https://bulwarkmail.org",
    downloadUrl: GITHUB,
    softwareVersion: version,
    releaseNotes: "https://bulwarkmail.org/changelog",
    license: "https://www.gnu.org/licenses/agpl-3.0.html",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    author: { "@id": ORGANIZATION_ID },
  };

  return (
    <div className="min-h-screen">
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [ORGANIZATION, WEBSITE, software] }} />
      <Navbar />

      <main>
        <HeroSection />
        <SponsorsSection />
        <FactsSection langs={langs ?? FALLBACK.langs} />
        <TileSection
          id="who"
          heading="Pick the page for your setup."
          tiles={[
            {
              title: "Hosters and email providers",
              text: "One Bulwark for every customer, under your brand or theirs.",
              href: "/hosting-providers",
            },
            {
              title: "Organisations",
              text: "Single sign-on, policies per domain or group, accessibility presets and a statement template.",
              href: "/organisations",
            },
            {
              title: "Small businesses",
              text: "A shared mailbox, shared calendars and out-of-office replies, installed as one container.",
              href: "/small-business",
            },
            {
              title: "Home and homelab",
              text: "One container next to Stalwart, arm64 images, or static files with no Node process.",
              href: "/homelab",
            },
          ]}
        />
        <TableSection
          heading="Stalwart is the mail server. Bulwark is the client."
          text="Stalwart stores your mail; Bulwark reads and writes it over JMAP and keeps no copy."
          link={{ label: "Setting up Stalwart", href: "/docs/getting-started/stalwart-setup" }}
          columns={["Stalwart does", "Bulwark adds"]}
          rows={[
            ["Receives and sends mail, filters spam", "Mail, calendar, contacts and files in one browser window"],
            ["Stores mailboxes, calendars, address books and files", "Search across all four, and push updates as they happen"],
            ["Holds the accounts, groups and shared mailboxes", "Policies, locks and signatures per domain or group"],
            ["Can be your OpenID Connect provider", "Sign-in through that provider or another one, and an admin console"],
          ]}
        />
        <AppsSection />
        {/* One row per kind of reader, each with a screenshot of the thing they came for. */}
        <FeatureRow
          heading="Set the rules once for every mailbox in a domain or group."
          text={
            <>
              Lock a setting and users see &ldquo;Set by your organisation&rdquo; next to it. Each domain or group can
              get its own signature, templates and external mail label, and people sign in through your identity
              provider.
            </>
          }
          link={{ label: "Bulwark for organisations", href: "/organisations" }}
          shot={{ name: "settings-locked", alt: "A setting in Bulwark locked by the administrator, labelled Set by your organisation" }}
        />
        <FeatureRow
          flip
          band
          heading="A shared mailbox the whole team can work from."
          text="A group mailbox in Stalwart shows up under Shared for every member. Everyone reads, files and replies from the team's address, and Drafts and Sent stay with the group. Thunderbird and phone mail apps keep working next to it."
          link={{ label: "Bulwark for small businesses", href: "/small-business" }}
          shot={{ name: "shared-mailbox", alt: "A shared Support mailbox under Shared, next to the user's own folders" }}
        />
        <FeatureRow
          heading="Every account in the house in one window."
          text="Sign in to your own mailbox and the family's at once and switch with one click."
          link={{ label: "Bulwark at home", href: "/homelab" }}
          shot={{ name: "account-switcher", alt: "The account switcher open, with two signed-in accounts" }}
        />
        <EditionsSection />
        <InstallSection />
        <ProjectsSection />
        <OpenSourceSection instances={instances ?? FALLBACK.instances} />
        <FaqSection />
      </main>

      <Footer />
    </div>
  );
}
