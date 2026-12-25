import Link from "@/components/site-link";
import { CodeBlock } from "@/components/code-block";
import { IMAP_COMMANDS, INSTALL_COMMAND } from "@/lib/site";

const GITHUB = "https://github.com/bulwarkmail/webmail";

/** The installer: run it, answer two questions, open the setup link. */
export function InstallerSteps() {
  return (
    <ol className="bw-steps">
      <li>
        <span className="bw-steps-n">1</span>
        <div>
          Run the installer as root on a Debian or Ubuntu server.
          <CodeBlock prompt code={INSTALL_COMMAND} label="Copy the install command" />
        </div>
      </li>
      <li>
        <span className="bw-steps-n">2</span>
        <div>
          Give it the hostname for the webmail and your Stalwart server&apos;s address. It sets up Docker, HTTPS with
          Let&apos;s Encrypt, a firewall and{" "}
          <Link href="/docs/deployment/updates" className="bw-link">
            automatic updates
          </Link>
          .
        </div>
      </li>
      <li>
        <span className="bw-steps-n">3</span>
        <div>
          Open the setup link it prints and set the admin password. The{" "}
          <Link href="/download" className="bw-link">
            install page
          </Link>{" "}
          lists the supported systems.
        </div>
      </li>
    </ol>
  );
}

/** The three Docker steps: run, open the setup link from the log, put a proxy in front. */
export function DockerSteps() {
  return (
    <ol className="bw-steps">
      <li>
        <span className="bw-steps-n">1</span>
        <div>
          Run the container.
          <CodeBlock
            prompt
            code="docker run -d --name bulwark -p 3000:3000 -v bulwark-data:/app/data ghcr.io/bulwarkmail/webmail:latest"
            label="Copy the command"
          />
        </div>
      </li>
      <li>
        <span className="bw-steps-n">2</span>
        <div>
          Run <code className="bw-icode">docker logs bulwark</code> and open the setup link it prints. The wizard checks
          your Stalwart server and sets the admin password.
        </div>
      </li>
      <li>
        <span className="bw-steps-n">3</span>
        <div>
          Put your{" "}
          <Link href="/docs/deployment/docker/reverse-proxy" className="bw-link">
            reverse proxy
          </Link>{" "}
          in front for HTTPS. The docs have examples for Caddy, nginx and Traefik.
        </div>
      </li>
    </ol>
  );
}

/** For Dovecot, mailcow and other IMAP servers: Bulwark with the Legacy Proxy. The page it links has every step. */
export function ImapSteps() {
  return (
    <ol className="bw-steps">
      <li>
        <span className="bw-steps-n">1</span>
        <div>
          Start Bulwark and its IMAP proxy on a server with Docker. Put in your own name for webmail.example.com.
          <CodeBlock code={IMAP_COMMANDS} label="Copy the commands" />
        </div>
      </li>
      <li>
        <span className="bw-steps-n">2</span>
        <div>
          Open <code className="bw-icode">/proxy/</code> at that name and enter an email address. The page finds your mail
          server and tests it.
        </div>
      </li>
      <li>
        <span className="bw-steps-n">3</span>
        <div>
          Set up Bulwark at <code className="bw-icode">/setup</code> and sign in with your mail password.{" "}
          <Link href="/docs/imap-proxy" className="bw-link">
            Use Bulwark with an IMAP server
          </Link>{" "}
          has each step, and what doesn&apos;t work this way.
        </div>
      </li>
    </ol>
  );
}

/** The three static-file steps for Bulwark Lite. */
export function LiteSteps() {
  return (
    <ol className="bw-steps">
      <li>
        <span className="bw-steps-n">1</span>
        <div>
          Download <code className="bw-icode">bulwark-lite-&lt;version&gt;.zip</code> from the{" "}
          <a href={`${GITHUB}/releases/latest`} target="_blank" rel="noopener noreferrer" className="bw-link">
            latest release
          </a>{" "}
          and unzip it.
        </div>
      </li>
      <li>
        <span className="bw-steps-n">2</span>
        <div>
          Set <code className="bw-icode">jmapServerUrl</code> in <code className="bw-icode">config.json</code> to your
          Stalwart server.
        </div>
      </li>
      <li>
        <span className="bw-steps-n">3</span>
        <div>
          Upload the folder and turn on the Permissive CORS policy in Stalwart&apos;s HTTP settings. The{" "}
          <Link href="/docs/deployment/static" className="bw-link">
            static hosting
          </Link>{" "}
          page has the steps, and how to let Stalwart serve Lite itself instead.
        </div>
      </li>
    </ol>
  );
}
