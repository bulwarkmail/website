// pm2 process for https://beta.bulwarkmail.org. Copied to
// /opt/bulwarkmail-website-beta/ecosystem.config.cjs by deploy/beta-deploy.sh.

// The mailbox the support request form sends from (src/lib/support-request.ts).
// The file holds SUPPORT_FORM_* lines as KEY=value, is owned by root with mode
// 600, and is not part of a release. Without it the form shows the mail address.
function supportFormEnv() {
  const env = {};
  let text = "";
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    text = require("node:fs").readFileSync("/opt/bulwarkmail-website-beta/support-form.env", "utf8");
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
      name: "bulwarkmail-website-beta",
      cwd: "/opt/bulwarkmail-website-beta/current",
      script: "/opt/bulwarkmail-website-beta/current/server.js",
      env: {
        NODE_ENV: "production",
        PORT: "3012",
        HOSTNAME: "127.0.0.1",
        NEXT_TELEMETRY_DISABLED: "1",
        ...supportFormEnv(),
      },
      max_memory_restart: "512M",
    },
  ],
};
