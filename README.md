<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/branding/logo-with-lettering/Bulwark%20Logo%20with%20Lettering%20White%20and%20Color.svg" />
  <source media="(prefers-color-scheme: light)" srcset="public/branding/logo-with-lettering/Bulwark%20Logo%20with%20Lettering%20Dark%20Color.svg" />
  <img src="public/branding/logo-with-lettering/Bulwark%20Logo%20with%20Lettering%20Dark%20Color.svg" alt="Bulwark" width="280" />
</picture>

# Bulwark website

The website and documentation for [Bulwark Webmail](https://github.com/bulwarkmail/webmail), in Next.js and Tailwind CSS.

</div>

---

## What's in here

One Next.js app serves the landing page at `/`, the pages for hosting providers, organisations, small businesses and homelab users, the support plans with their sign-up at `/support`, the /choose quiz, /brand and /press at https://bulwarkmail.org, and the documentation at https://docs.bulwarkmail.org, rendered from the Markdown under [`docs/`](docs/).

The source writes a docs page as `/docs/guides/x`, whatever its address is. `src/lib/site.ts` turns that into the address on the docs host, and `src/lib/routing.ts` decides what each host answers and where the old addresses lead.

## Quick start

### Development

```bash
git clone https://github.com/bulwarkmail/website.git
cd website
npm install
npm run dev
```

Open [http://localhost:3001](http://localhost:3001) for the site and [http://docs.localhost:3001](http://docs.localhost:3001) for the docs. Browsers resolve `docs.localhost` on their own.

### Production build

```bash
export NEXT_PUBLIC_SITE_URL=http://localhost:3000 NEXT_PUBLIC_DOCS_URL=http://docs.localhost:3000
npm run build
npm start
```

Both addresses are built into the pages. Without the two settings they are the ones of the live site. `bash deploy/smoke.sh 3000 "$NEXT_PUBLIC_SITE_URL" "$NEXT_PUBLIC_DOCS_URL"` checks what both hosts answer.

## Project structure

```
src/
├── app/                      # Next.js App Router
│   ├── layout.tsx            # Fonts, metadata, favicon, theme bootstrap script
│   ├── page.tsx              # Landing page
│   ├── hosting-providers/, organisations/, small-business/, homelab/   # Audience pages
│   ├── support/              # Planned support plans, the sign-up and its confirmation page
│   ├── choose/, brand/, press/                     # Quiz, brand page, press kit
│   ├── docs/                 # Documentation index and [...slug] pages
│   ├── install/              # curl-able install script redirect
│   ├── api/docs-search/      # Docs search endpoint
│   ├── mcp/                  # MCP server for the docs (lib/mcp.ts), public and read-only
│   ├── api/support-signup/   # The sign-up and its confirmation
│   ├── sitemap.ts, robots.ts
│   └── globals.css           # Tokens (raspberry, light and dark), editorial styles
├── components/
│   ├── install-choice.tsx    # Docker / static files tabs in the install section
│   ├── edition-quiz.tsx      # The /choose quiz
│   ├── theme-provider.tsx, theme-image.tsx
│   ├── navbar.tsx, footer.tsx, bulwark-mark.tsx
│   └── docs/                 # Page list, search, navbar, pictures
└── lib/
    ├── site.ts, routing.ts   # The two hosts, and what each one answers
    ├── docs-nav.ts           # The page list of the docs, in one place
    ├── docs-moves.ts         # Docs pages and headings that moved. Entries stay for good
    ├── docs.ts               # Markdown loading, front matter, search
    ├── click-events.ts       # The clicks the site counts, listed in docs/legal/privacy.md
    ├── editions.ts           # Front matter `edition:` for the page note and search tag
    └── og.ts                 # Open Graph card paths
docs/                         # Documentation content (Markdown with front matter). A file's path is its address
public/
├── branding/                 # Logos and favicons
├── screenshots/              # Product screenshots, light-/dark- pairs (docs, landing, press page)
├── beauty/                   # Framed versions for the press kit
├── press/                    # Press kit: logos, framed shots, cards, boilerplate
└── og-full.png               # Social card
```

Every image under `public/screenshots`, `public/beauty` and `public/press` is
generated from a demo instance of the webmail by the scripts in the
[branding repository](https://github.com/bulwarkmail/branding) (`scripts/README.md`
there); `node scripts/sync.mjs` copies them into this repo. Nothing is edited
by hand, so after a UI change you run the scripts again.

## Tech stack

|               |                                                   |
| ------------- | ------------------------------------------------- |
| **Framework** | [Next.js 16](https://nextjs.org/) with App Router |
| **Language**  | TypeScript                                        |
| **Styling**   | [Tailwind CSS v4](https://tailwindcss.com/)       |
| **Markdown**  | unified / remark / rehype pipeline                |
| **Icons**     | [Tabler Icons](https://tabler.io/icons)             |

## Documentation

Documentation is written in Markdown under the `docs/` directory. Files use gray-matter frontmatter for metadata:

```md
---
title: Page Title
description: A brief description.
---

# Content here
```

`src/lib/docs-nav.ts` is the page list: add a new page there, in the group of the people it is for. When a page or a heading moves, add its old place to `src/lib/docs-moves.ts`, because released versions of Bulwark link to it. `npm test` checks the page list, every link with its #heading, every moved address and the addresses other repositories use (`src/lib/linked-addresses.txt`).

The documentation system supports:

- GitHub Flavored Markdown
- Syntax-highlighted code blocks with copy button
- Full-text search
- An `edition: full | lite | both` front-matter field (default `both`) with an `editionNote:` sentence. Every page is shown to every reader; a page marked `full` or `lite` needs the note, or the build fails, and opens with a "Not in Lite." or "Bulwark Lite." note that carries the sentence, and search results get a small tag. Inside a page, `<div class="bw-note bw-note-brand"><b>Not in Lite.</b> …</div>` is an inline note.
- A picture with numbers over it: a fenced block with the language `picture`. The files are `light-<name>.webp` and `dark-<name>.webp` in `public/screenshots`. `width` is the widest it is shown, in browser pixels. A marker is `number | x | y | text`, with x and y in percent of the picture to the middle of the circle. The page draws the circles and puts the list with the same numbers below.

  ````md
  ```picture
  name: admin-policy
  alt: The Policy page of the admin console with one feature off and locked
  width: 680
  1 | 12.5 | 18 | **Applies to** picks the domain or group the policy is for.
  2 | 91 | 44 | The switch turns the feature on or off.
  ```
  ````
- `faq: true` in the front matter when every `##` heading is a question with its answer below; the page then carries FAQPage structured data.
- A `{{BULWARK_VERSION}}` token for the first Bulwark release that works with Stalwart 1.0, usable in the body, the title and the description. The value is `FIRST_BULWARK_FOR_STALWART_1` in `src/lib/version.ts`. The same file holds the oldest supported Stalwart, which the code in `src` imports.

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/my-change`)
3. Commit using [Conventional Commits](https://www.conventionalcommits.org/) (`git commit -m 'docs: add my change'`)
4. Push to the branch (`git push origin feature/my-change`)
5. Open a Pull Request

## Related

- [Bulwark Webmail](https://github.com/bulwarkmail/webmail) - The webmail client
- [Stalwart Mail Server](https://github.com/stalwartlabs/mail-server) - The mail server Bulwark is built for
