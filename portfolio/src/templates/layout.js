import { esc, cx, map, svg } from './util.js';

/**
 * Inline, render-blocking on purpose: tags <html> with `motion` or
 * `reduced-motion` before first paint so reveal animations never flash.
 * Its SHA-256 hash is allowed in the CSP (public/_headers) — if you change
 * this string, update the hash there (see README).
 */
export const MOTION_SCRIPT =
  "document.documentElement.classList.add(matchMedia('(prefers-reduced-motion: reduce)').matches?'reduced-motion':'motion')";

/** Absolute URL helper for SEO tags. */
const abs = (site, path = '/') => new URL(path, site.url.endsWith('/') ? site.url : `${site.url}/`).href;

function head({ content, title, description, path, image, jsonLd, page }) {
  const { site } = content;
  const pageTitle = title ? `${title} — ${site.name}` : site.title;
  const desc = description || site.description;
  const url = abs(site, path);
  const og = abs(site, image || site.ogImage);
  return `<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(pageTitle)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(url)}">
<meta name="theme-color" content="${esc(site.themeColor)}">
<meta name="color-scheme" content="dark light">
<script>${MOTION_SCRIPT}</script>
<link rel="preload" href="/fonts/inter-latin-opsz-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/outfit-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/src/css/main.css">
${page === 'home' ? '<link rel="preload" href="/assets/svg/hero-name.svg" as="image" fetchpriority="high">' : ''}
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(pageTitle)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(og)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="${esc(site.locale)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(pageTitle)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${esc(og)}">
${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>` : ''}
</head>`;
}

/** JSON-LD Person schema (used on the home page). */
export function personSchema(content, images) {
  const { site, contact } = content;
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: site.name,
    jobTitle: site.role,
    url: site.url,
    image: abs(site, `/assets/img/${images.portrait.slug}-${images.portrait.widths.at(-1)}.webp`),
    email: `mailto:${contact.email}`,
    telephone: contact.phone.href.replace('tel:', ''),
    address: { '@type': 'PostalAddress', addressLocality: 'Chott Mariem, Sousse', addressCountry: 'TN' },
    sameAs: [contact.linkedin.href],
  };
}

function nav(content, active) {
  const links = map(
    content.nav,
    (l) =>
      `<li><a href="${esc(l.href)}" class="nav-link" data-nav-link="${esc(l.id)}" data-label="${esc(l.label)}"${l.id === active ? ' aria-current="page"' : ''}>${esc(l.label)}</a></li>`,
  );
  return `<header class="site-nav" data-nav>
  <nav class="site-nav__inner" aria-label="Main">
    <a href="/" class="site-nav__logo" aria-label="${esc(content.site.name)} — home">${svg('logo', { width: 28, height: 36, cls: 'site-nav__logo-img' })}</a>
    <button type="button" class="site-nav__toggle" aria-expanded="false" aria-controls="site-menu" data-nav-toggle>
      <span class="sr-only">Menu</span><span class="site-nav__burger" aria-hidden="true"></span>
    </button>
    <ul class="site-nav__links" id="site-menu">${links}</ul>
  </nav>
</header>`;
}

function footer(content) {
  const { contact, footer: f } = content;
  const item = (icon, inner) => `<li class="footer-item">${svg(icon, { cls: 'footer-item__icon' })}${inner}</li>`;
  return `<footer class="site-footer" id="footer">
  <div class="site-footer__inner">
    <h2 class="site-footer__title">${esc(f.title)}</h2>
    <div class="site-footer__cols">
      <ul class="site-footer__list">
        ${item('icon-mail', `<a href="mailto:${esc(contact.email)}" class="footer-link">${esc(contact.email)}</a>
          <button type="button" class="copy-btn" data-copy="${esc(contact.email)}" data-copied-label="${esc(f.copiedLabel)}" aria-label="${esc(f.copyLabel)}">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>
            <span class="copy-btn__tip" aria-hidden="true">${esc(f.copyLabel)}</span>
          </button>`)}
        ${item('icon-phone', `<a href="${esc(contact.phone.href)}" class="footer-link">${esc(contact.phone.label)}</a>`)}
        ${item('icon-whatsapp', `<a href="${esc(contact.whatsapp.href)}" class="footer-link" target="_blank" rel="noopener">${esc(contact.whatsapp.label)}<span class="sr-only"> (WhatsApp, opens in a new tab)</span></a>`)}
        ${item('icon-location', `<span>${esc(contact.location)}</span>`)}
      </ul>
      <ul class="site-footer__list">
        ${item('icon-linkedin', `<a href="${esc(contact.linkedin.href)}" class="footer-link" target="_blank" rel="noopener">${esc(contact.linkedin.label)}<span class="sr-only"> on LinkedIn (opens in a new tab)</span></a>`)}
        ${item('icon-cv', `<a href="${esc(contact.cv.href)}" class="footer-link" download>${esc(contact.cv.label)}</a>`)}
      </ul>
    </div>
  </div>
</footer>`;
}

/**
 * Full HTML document.
 * @param {object} o  content, page (data-page id), active nav id, main HTML,
 *                    bodyClass, plus SEO fields (title, description, path, image, jsonLd)
 */
export function layout(o) {
  return `<!doctype html>
<html lang="${esc(o.content.site.locale)}">
${head(o)}
<body class="${cx('page', o.bodyClass)}" data-page="${esc(o.page)}">
<a href="#main" class="skip-link">Skip to content</a>
${nav(o.content, o.active)}
<main id="main" tabindex="-1">
${o.main}
</main>
${o.footer === false ? '' : footer(o.content)}
<div class="toast" role="status" aria-live="polite" data-toast></div>
<script type="module" src="/src/js/main.js"></script>
</body>
</html>`;
}
