# Mayssa Braham — Portfolio

Static portfolio built from the Figma file *Portfolio* (1728 px desktop frames).
Vite + vanilla JS + Tailwind CSS, Lenis smooth scrolling, deployed on Cloudflare Pages.

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # -> dist/
npm run preview    # serve dist/ on http://localhost:4173
```

Requires Node 20+.

## Editing content — `content/content.json`

All text, links, projects and image references live in **one file**. Change it and the
site rebuilds; no code changes needed.

| Key | What it controls |
| --- | --- |
| `site` | Name, SEO title/description, **`url`** (set this to your real domain — used for canonical URLs, Open Graph, sitemap) |
| `contact` | Email, phones, WhatsApp, location, LinkedIn URL, CV file, booking link, **`formspreeId`** |
| `nav` | Menu labels and links |
| `home.*` | Hero, About, latest projects, process steps, testimonials |
| `pricing` | Packs, prices, call to action |
| `contactPage` | Contact page texts and form labels |
| `projects[]` | Work grid order, card image, and each `caseStudy` |

Text supports `**bold**` and line breaks (`\n`).

**Placeholders to replace**

- `contact.linkedin.href` — your LinkedIn profile URL.
- `public/files/mayssa-braham-cv.pdf` — replace with your real CV (keep the name, or update `contact.cv.href`).
- `contact.formspreeId` — see *Contact form* below.
- `contact.bookingUrl` — e.g. a Calendly link (currently opens an email).
- `site.url` — your production domain.

### Case studies

`projects[].caseStudy.blocks` is an ordered list of blocks: `intro`, `section`, `text`,
`cards`, `image`, `gallery`, `quote`, `stats` (documented at the top of
`src/templates/case.js`). Reorder, edit or delete blocks freely.

### Images

1. Put the image in `assets-src/img/` (sub-folders allowed).
2. Run `npm run images` → AVIF + WebP at several widths in `public/assets/img/`
   (file names include a content hash, so they can be cached forever).
3. Reference it in `content.json` by its path without extension, e.g. `"case/effia/hero"`.

SVGs (logo, hero lettering, icons) live in `public/assets/svg/`. They are cached for a year,
so **rename** an SVG if you change it.

## Contact form

1. Create a free form at https://formspree.io and copy its ID (the part after `/f/`).
2. Put it in `content.json` → `contact.formspreeId`.

Without an ID the form still works: it opens the visitor's email app with the message
pre-filled. Validation, sending, success and error states are built in.

## Deploy to Cloudflare Pages (Wrangler)

```bash
npx wrangler login
```

```bash
npx wrangler pages project create portfolio --production-branch main
```

```bash
npm run deploy
```

`npm run deploy` builds and uploads `dist/`. Your site is then live at
`https://portfolio.pages.dev` (or the name Cloudflare assigns if taken).

### Custom domain

Cloudflare dashboard → **Workers & Pages** → *portfolio* → **Custom domains** →
**Set up a custom domain** → enter the domain → follow the DNS instructions (automatic if the
domain's DNS is already on Cloudflare). Then set `site.url` in `content.json` and redeploy.

## Project structure

```
content/content.json   all editable content
src/templates/         build-time HTML templates (rendered by vite.config.js)
src/css/               tokens.css (Figma design tokens), fonts.css, main.css
src/js/                nav, reveal, timeline, copy email, contact form
public/                fonts, SVGs, generated images, _headers, _redirects, favicons
assets-src/img/        source images for `npm run images`
scripts/               image optimizer, icon/OG generator, Figma import tools
design/                Figma reference screenshots
```

Pages are rendered to static HTML at build time (no client-side rendering): good for SEO and
no layout shift. Generated page stubs (`index.html`, `work/`, …) are git-ignored.

## Notes

- **Fonts**: Inter (optical-size variable) replaces SF Pro, whose licence does not allow web
  embedding. Outfit, Quicksand and Space Mono are the Figma fonts. All are self-hosted woff2.
- **Motion**: CSS + IntersectionObserver reveals and Lenis. GSAP was not needed, which keeps
  the JavaScript under 10 kB gzip. Everything respects `prefers-reduced-motion`.
- **CSP**: `public/_headers` allows the small inline script in `src/templates/layout.js`
  by hash. If you change that script, update the `sha256-…` value.
- **Figma import** (`scripts/figma-*.py`) needs the Figma file JSON in `design/raw/` and a
  Figma token; see the docstrings. Not needed to edit or deploy the site.
