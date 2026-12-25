import Link from "@/components/site-link";
import type { Metadata } from "next";
import { InstallQuickstart } from "@/components/docs/install-quickstart";
import { Tile } from "@/components/ui";
import { VersionTable } from "@/components/version-table";
import { pageMetadata } from "@/lib/og";

export const metadata: Metadata = pageMetadata({
  title: "Documentation - Bulwark Webmail for Stalwart",
  description:
    "Documentation for Bulwark, the open-source JMAP webmail client for Stalwart Mail Server: installation, configuration, features, and Docker deployment.",
  path: "/docs",
});

export default function DocsPage() {
  return (
    <div className="bw-docs-wide prose-docs">
      <h1>Documentation</h1>
      <p>
        Three steps take you from a Stalwart server to a working inbox. The rest of the manual is
        reference: configuration, features, deployment and the extension API. If you are deciding whether Bulwark
        fits, start with the page written for <Link docs href="/organisations">organisations</Link>,{" "}
        <Link docs href="/small-business">small businesses</Link> or <Link docs href="/homelab">homelabs</Link>.
      </p>

      {/* The numbers are a real sequence. */}
      <h2 id="start-here">Start here</h2>
      <ol className="bw-steps" style={{ maxWidth: 760 }}>
        <li>
          <span className="bw-steps-n">1</span>
          <div>
            <strong>Have Stalwart running.</strong> Stalwart is the mail server. The{" "}
            <Link docs href="/docs/getting-started/stalwart-setup">Stalwart setup</Link> page covers installing it
            first. Which versions work together:
            <VersionTable />
          </div>
        </li>
        <li>
          <span className="bw-steps-n">2</span>
          <div>
            <strong>Run the container.</strong> Docker is the only requirement. There is nothing to clone and no{" "}
            <code>.env</code> file to write first.
            <InstallQuickstart />
          </div>
        </li>
        <li>
          <span className="bw-steps-n">3</span>
          <div>
            <strong>Open the setup link.</strong> <code>docker logs bulwark</code> prints a link with a one-time
            setup token, valid for an hour. The setup wizard checks your JMAP server, chooses OAuth or password
            sign-in, generates a session secret and sets the admin password. The{" "}
            <Link docs href="/docs/getting-started/configuration">configuration</Link> and{" "}
            <Link docs href="/docs/getting-started/configuration/authentication">authentication</Link> pages cover each
            screen.
          </div>
        </li>
      </ol>
      <p>
        Bulwark Lite has no container and no wizard: download the zip from a{" "}
        <a href="https://github.com/bulwarkmail/webmail/releases/latest">release</a>, set <code>jmapServerUrl</code> in{" "}
        <code>config.json</code>, upload the folder to any web host and allow CORS in Stalwart. The{" "}
        <Link docs href="/docs/getting-started/lite">Lite guide</Link> has the details.
      </p>

      <h2 id="install-paths">Choose how to install</h2>
      <div className="bw-tiles bw-tiles-3" style={{ marginTop: 16 }}>
        <Tile
          href="/docs/deployment/docker"
          title="Docker"
          text="One container and a setup wizard. The route for most installs."
        />
        <Tile
          href="/docs/deployment/docker/compose"
          title="Compose with Stalwart"
          text="One Compose file brings up Stalwart and Bulwark together, for a new mail server."
        />
        <Tile
          href="/docs/deployment/stalwart-app"
          title="Install on Stalwart"
          text="Stalwart serves Bulwark Lite from its own address. No web server to run and no CORS setting."
        />
        <Tile
          href="/docs/getting-started/lite"
          title="Bulwark Lite"
          text="The same client as static files, uploaded to any web host."
        />
        <Tile
          href="/docs/deployment/manual"
          title="Manual install"
          text="A standalone tarball or your own build, run under systemd or PM2."
        />
        <Tile
          href="/docs/deployment/kubernetes"
          title="Kubernetes"
          text="HelmForge's community Helm chart. Set the image tag yourself, since its default lags behind."
        />
      </div>

      <h2 id="help">When something doesn&apos;t work</h2>
      <p>
        <Link docs href="/docs/guides/troubleshooting">Troubleshooting</Link> collects the problems people run into most:
        sign-in failures, an empty mailbox tree, sending limits, push, a setup wizard that comes back, and plugins
        that do nothing. The{" "}
        <Link docs href="/docs/guides">guides</Link> walk through the admin console, sign-in, plugins and the
        organisation settings step by step.
      </p>
    </div>
  );
}
