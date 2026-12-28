import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The deploys (.github/workflows/beta.yml, production.yml) ship a
  // self-contained server. Local `next start` runs from the checkout, so
  // standalone output stays opt-in.
  ...(process.env.NEXT_OUTPUT_STANDALONE === "1" ? { output: "standalone" as const } : {}),
  reactCompiler: true,
  // lib/routing.ts drops the slash, together with the other redirects, so an
  // address that needs both is redirected once.
  skipTrailingSlashRedirect: true,
  turbopack: {
    root: __dirname,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'" },
        ],
      },
      {
        // Screenshot sizes from scripts/build-images.mjs. Their names carry a
        // hash of the source, so a changed screenshot gets new names.
        source: "/_img/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
  async redirects() {
    return [
      // The one-line installer and the Proxmox host command are release assets
      // of the webmail repository; curl -fsSL follows the redirect.
      {
        source: "/install.sh",
        destination: "https://github.com/bulwarkmail/webmail/releases/latest/download/install.sh",
        permanent: false,
      },
      {
        source: "/proxmox.sh",
        destination: "https://github.com/bulwarkmail/webmail/releases/latest/download/proxmox.sh",
        permanent: false,
      },
      // RFC 9116 puts security.txt under /.well-known; some scanners still try the root.
      { source: "/security.txt", destination: "/.well-known/security.txt", permanent: true },
    ];
  },
  async rewrites() {
    // The docs host: src/proxy.ts marks each request with what to serve. A
    // rewritten path is matched against the rules after it, so for each mark the
    // rule for a page comes before the one for the start page.
    const serve = (value: string) => [{ type: "header" as const, key: "x-bulwark-serve", value }];
    const beforeFiles = [
      { source: "/:slug+", has: serve("page"), destination: "/docs/:slug+" },
      { source: "/", has: serve("page"), destination: "/docs" },
      { source: "/:slug+", has: serve("markdown"), destination: "/docs-md/:slug+" },
      { source: "/", has: serve("markdown"), destination: "/llms.txt" },
      { source: "/:slug(.+)\\.md", has: serve("markdown-file"), destination: "/docs-md/:slug" },
      { source: "/:file", has: serve("file"), destination: "/docs-files/:file" },
    ];
    return { beforeFiles, afterFiles: [], fallback: [] };
  },
};

export default nextConfig;
