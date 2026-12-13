// pm2 process for https://bulwarkmail.org. Copied to
// /opt/bulwarkmail-website-prod/ecosystem.config.cjs by
// deploy/production-deploy.sh. nginx proxies 127.0.0.1:3010.

// The mailbox the sign-up for the support plans sends from (src/lib/site-mail.ts).
// The file holds SUPPORT_FORM_* lines as KEY=value, is owned by root with mode
// 600, and is not part of a release. Without it the form shows the mail address.
function supportFormEnv() {
  const env = {};
  let text = "";
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    text = require("node:fs").readFileSync("/opt/bulwarkmail-website-prod/support-form.env", "utf8");
  } catch {
    return env;
  }
  for (const line of text.split(/\r?\n/)) {
    const match = /^(SUPPORT_FORM_[A-Z_]+)=(.*)$/.exec(line.trim());
    if (match) env[match[1]] = match[2];
  }
  return env;
}

module.exports = {
  apps: [
    {
      name: "bulwarkmail-website",
      cwd: "/opt/bulwarkmail-website-prod/current",
      script: "/opt/bulwarkmail-website-prod/current/server.js",
      env: {
        NODE_ENV: "production",
        PORT: "3010",
        HOSTNAME: "127.0.0.1",
        NEXT_TELEMETRY_DISABLED: "1",
        // Pending and confirmed sign-ups (src/lib/support-signup-store.ts). Outside
        // the releases, so a deploy keeps them.
        SUPPORT_SIGNUP_DIR: "/opt/bulwarkmail-website-prod/support-signups",
        // The sign-in name of the sending account is mailer@; its mails go out as noreply@.
        SUPPORT_FORM_FROM: "noreply@bulwarkmail.org",
        ...supportFormEnv(),
      },
      max_memory_restart: "512M",
    },
  ],
};
