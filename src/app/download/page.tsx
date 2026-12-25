import type { Metadata } from "next";
import Link from "@/components/site-link";
import { ArrowRight } from "@/components/icons";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { CodeBlock } from "@/components/code-block";
import { FeatureRow, TableSection, TextSection } from "@/components/sections";
import { ICON } from "@/lib/icon";
import { pageMetadata } from "@/lib/og";
import { INSTALL_COMMAND, LATEST_RELEASE, PROXMOX_COMMAND } from "@/lib/site";

// =============================================================================
// /download: the installer line first, then what it does and where it runs,
// then every other way to install. Each way is one section on the page, in
// the order a reader should consider them. The VM images and the Proxmox
// host command sit between "Supported systems" and the Compose move.
// =============================================================================

const TITLE = "Install Bulwark";
const DESCRIPTION =
  "One command installs Bulwark Webmail on a Debian or Ubuntu server, with Caddy and Let's Encrypt, automatic updates and a firewall. Or run it with Docker, Kubernetes, Node.js or as static files.";

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, path: "/download" });

const link = (href: string, label: string) => (
  <Link href={href} className="bw-link">
    {label}
  </Link>
);

const SETS_UP: [React.ReactNode, React.ReactNode][] = [
  ["Docker", "From Docker's own repository. A Docker that already works stays as it is."],
  ["Bulwark Webmail", "The container, pulled by version, pinned by digest and checked against its build provenance before it starts."],
  ["Caddy", "Serves the webmail over HTTPS with a certificate from Let's Encrypt. Behind your own proxy, it stays on 127.0.0.1."],
  [
    "Automatic updates",
    <>
      New releases install in a nightly window without signing anyone out, with a backup first and a rollback when a
      release doesn&apos;t come up. {link("/docs/deployment/updates", "How updates work")}
    </>,
  ],
  ["Security updates", "The system's security updates install every day; a reboot they need happens in the window."],
  ["Firewall", "Lets in SSH and ports 80 and 443, and nothing else."],
];

const QUESTIONS: [React.ReactNode, React.ReactNode][] = [
  ["Hostname for the webmail", "mail.example.com"],
  ["Your mail server's JMAP URL", "https://mail.example.com"],
];

const SYSTEMS: [React.ReactNode, React.ReactNode][] = [
  ["Debian", "12 and 13"],
  ["Ubuntu", "22.04 and 24.04"],
  ["Processors", "amd64 and arm64"],
  ["Machine", "A server or VM with systemd, 1 GB of memory and 4 GB of free disk"],
  ["Network", "A hostname pointing at the machine and ports 80 and 443 open, or a proxy of your own in front"],
];

// The images' names carry the version, so the rows name the format and the
// section links the latest release instead of a file.
const IMAGES: [React.ReactNode, React.ReactNode][] = [
  ["qcow2,\u00a0amd64", "Proxmox VE, KVM with libvirt, OpenStack and other clouds that take qcow2"],
  ["qcow2,\u00a0arm64", "The same on arm64 hosts"],
  ["OVA,\u00a0amd64", "VirtualBox and VMware"],
  ["VHDX,\u00a0amd64", "Hyper-V generation 2, zipped"],
];

const OTHER_WAYS: [React.ReactNode, React.ReactNode][] = [
  [link("/docs/deployment/docker", "Docker"), "The container on any Docker host, behind a proxy you run"],
  [link("/docs/deployment/docker/compose", "Docker Compose"), "Bulwark next to Stalwart in one Compose file"],
  [link("/docs/imap-proxy", "With an IMAP server"), "Bulwark for Dovecot, mailcow or a hosting provider, in one Compose file"],
  [link("/docs/deployment/kubernetes", "Kubernetes"), "The project's manifests with several replicas, or a community Helm chart"],
  [link("/docs/deployment/manual", "Manual"), "The standalone Node.js build, without Docker"],
  [link("/docs/getting-started/lite", "Bulwark Lite"), "Static files on any web server or in Stalwart, with no server process"],
];

export default function DownloadPage() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <main>
        <section className="bw-field bw-hero bw-hero-plain">
          <div className="bw-w">
            <div className="bw-hero-text">
              <h1 className="bw-h1">{TITLE}</h1>
              <p className="bw-lead">
                One command installs Bulwark on a Debian or Ubuntu server, with HTTPS and automatic updates. It installs
                the webmail for the Stalwart server you already run.
              </p>
              <div style={{ maxWidth: 720, width: "100%" }}>
                <CodeBlock prompt code={INSTALL_COMMAND} label="Copy the install command" />
              </div>
              <p className="bw-muted">
                Run it as root, or put <code className="bw-icode">sudo</code> in front of{" "}
                <code className="bw-icode">sh</code>. {link("/docs/deployment/installer", "Install with the installer")}{" "}
                has the flags for unattended installs and what each check means. An AI agent can follow the{" "}
                {link("/docs/getting-started/ai-agents", "install guide for AI agents")}.
              </p>
              <Link href="/docs/imap-proxy" className="bw-tlink">
                I have an IMAP server <ArrowRight size={16} {...ICON} />
              </Link>
            </div>
          </div>
        </section>

        <TableSection heading="What it sets up." columns={["Part", "What it does"]} rows={SETS_UP} />

        <TableSection
          band
          heading="It asks two things."
          text="At the end it prints a link to the setup wizard, where you set the admin password."
          columns={["Question", "Example"]}
          rows={QUESTIONS}
          link={{ label: "Unattended installs", href: "/docs/deployment/installer#unattended-installs" }}
        />

        <TableSection heading="Supported systems." columns={["System", "Supported"]} rows={SYSTEMS} />

        <TableSection
          band
          heading="Or start from a VM image."
          text={
            <>
              Debian 13 with Bulwark set up by the same installer, from 1.25 on. The first start asks the two questions
              on the console, or takes the answers from cloud-init. {link("/docs/deployment/installer/vm-image", "The VM image")}{" "}
              says how to import and start it.
            </>
          }
          columns={["File", "For"]}
          rows={IMAGES}
          link={{ label: "Download from the latest release", href: LATEST_RELEASE }}
        />

        <FeatureRow
          heading="On Proxmox VE, one command."
          text="Run it as root in the node's shell. It downloads the image for the node, checks it, and creates and starts the VM."
          code={{ code: PROXMOX_COMMAND, label: "Copy the Proxmox command", prompt: true }}
          link={{ label: "Flags and what it creates", href: "/docs/deployment/installer/proxmox" }}
        />

        <TextSection
          band
          heading="Already running Bulwark with Compose?"
          text="Run the same command on that machine. It takes over the container's data and settings where they are, and from then on the install updates itself."
          links={[{ label: "Moving from a Compose install", href: "/docs/deployment/installer/from-compose" }]}
        />

        <TableSection
          heading="Other ways to install."
          text="These leave the host, the proxy and updates to you."
          columns={["Way", "For"]}
          rows={OTHER_WAYS}
        />

        <TextSection
          heading="Everything about the installer."
          text="Updates and their settings, the bulwark command on the host, backups, and how the updater is secured."
          links={[
            { label: "Automatic updates", href: "/docs/deployment/updates" },
            { label: "The bulwark command", href: "/docs/deployment/installer/command" },
            { label: "Backup and restore", href: "/docs/deployment/installer/backups" },
            { label: "How the updater is secured", href: "/docs/deployment/installer/security" },
          ]}
        />
      </main>
      <Footer />
    </div>
  );
}
