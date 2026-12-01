/**
 * Small, dependency-free helpers shared by all templates.
 * Templates are plain functions returning HTML strings; they run at build
 * time only (see vite.config.js), so none of this code ships to the browser.
 */

/** Escape text for safe insertion into HTML. */
export const esc = (value = '') =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/**
 * Light formatting for content.json strings:
 * **bold** -> <strong>, newline -> <br>. Everything else is escaped.
 */
export const rich = (value = '') =>
  esc(value)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br>');

/** Join class names, skipping falsy values. */
export const cx = (...parts) => parts.filter(Boolean).join(' ');

/** Render each item with fn and join the results. */
export const map = (items = [], fn) => items.map(fn).join('');

/**
 * Responsive <picture> from the generated image manifest (npm run images).
 * @param {object} images   manifest (src/generated/images.json)
 * @param {string} name     image key, e.g. "portrait" or "case/effia/hero"
 * @param {object} opts     alt, sizes, class, imgClass, eager, width/height override
 */
export function pic(images, name, { alt = '', sizes = '100vw', cls = '', imgCls = '', eager = false, priority = false } = {}) {
  const img = images[name];
  if (!img) throw new Error(`Image "${name}" is missing from src/generated/images.json — add it to assets-src and run "npm run images".`);
  const set = (ext) => img.widths.map((w) => `/assets/img/${img.slug}-${w}.${ext} ${w}w`).join(', ');
  const fallback = `/assets/img/${img.slug}-${img.widths[Math.min(1, img.widths.length - 1)]}.webp`;
  return `<picture class="${esc(cls)}"><source type="image/avif" srcset="${set('avif')}" sizes="${esc(sizes)}"><source type="image/webp" srcset="${set('webp')}" sizes="${esc(sizes)}"><img src="${fallback}" alt="${esc(alt)}" width="${img.width}" height="${img.height}" class="${esc(imgCls)}" ${eager ? '' : 'loading="lazy" '}decoding="async"${priority ? ' fetchpriority="high"' : ''}></picture>`;
}

/** <img> for a static SVG in /public/assets/svg. */
export const svg = (name, { alt = '', cls = '', width, height } = {}) =>
  `<img src="/assets/svg/${name}.svg" alt="${esc(alt)}" class="${esc(cls)}"${width ? ` width="${width}"` : ''}${height ? ` height="${height}"` : ''}${alt ? '' : ' aria-hidden="true"'} decoding="async">`;

/** Bracketed monospace label, e.g. [ ABOUT ME ]. */
export const label = (text, cls = '') => `<p class="${cx('label', cls)}">[ ${esc(text)} ]</p>`;
