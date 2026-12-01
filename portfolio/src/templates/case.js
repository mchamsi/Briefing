import { esc, rich, cx, map, pic } from './util.js';

/**
 * Case-study renderer. A case study is an ordered list of blocks in
 * content.json (projects[].caseStudy.blocks). Supported block types:
 *
 *  { "type": "intro",   "label", "title", "subtitle", "text", "image", "alt" }
 *  { "type": "section", "num", "label", "title", "text" }       — section heading + side text
 *  { "type": "text",    "title"?, "text" }                       — free paragraph(s)
 *  { "type": "cards",   "columns", "items": [{ "tag", "title", "text" }] }
 *  { "type": "image",   "image", "alt", "caption"?, "size": "full" | "wide" | "medium" }
 *  { "type": "gallery", "columns", "items": [{ "image", "alt", "caption"? }] }
 *  { "type": "quote",   "text", "author"?, "role"? }
 *  { "type": "stats",   "items": [{ "value", "label" }] }
 */

const sizesFor = (cols) => (cols > 1 ? `(min-width: 1024px) ${Math.round(84 / cols)}vw, 92vw` : '(min-width: 1728px) 1436px, 92vw');

const blocks = {
  intro: (b, images) => `<section class="cs-intro">
    ${b.image ? `<div class="cs-intro__media" data-reveal>${pic(images, b.image, { alt: b.alt || '', sizes: '(min-width: 1024px) 40vw, 92vw', eager: true, priority: true, imgCls: 'cs-intro__img' })}</div>` : ''}
    <div class="cs-intro__text" data-reveal-group>
      ${b.label ? `<p class="cs-label" data-reveal>${esc(b.label)}</p>` : ''}
      <h1 class="cs-intro__title" data-reveal>${esc(b.title)}${b.subtitle ? `<span class="cs-intro__subtitle">${esc(b.subtitle)}</span>` : ''}</h1>
      ${b.text ? `<div class="cs-prose" data-reveal>${paragraphs(b.text)}</div>` : ''}
    </div>
  </section>`,

  section: (b) => `<header class="cs-section" data-reveal-group>
    <div class="cs-section__head" data-reveal>
      ${b.num ? `<p class="cs-section__num">${esc(b.num)}</p>` : ''}
      ${b.label ? `<p class="cs-label">${esc(b.label)}</p>` : ''}
      <h2 class="cs-section__title">${rich(b.title)}</h2>
    </div>
    ${b.text ? `<div class="cs-section__text cs-prose" data-reveal>${paragraphs(b.text)}</div>` : ''}
  </header>`,

  text: (b) => `<div class="cs-text" data-reveal>
    ${b.title ? `<h3 class="cs-text__title">${rich(b.title)}</h3>` : ''}
    <div class="cs-prose">${paragraphs(b.text)}</div>
  </div>`,

  cards: (b) => `<ul class="cs-cards" style="--cols:${b.columns || b.items.length}" data-reveal-group>
    ${map(
      b.items,
      (c, i) => `<li class="cs-card" data-reveal style="--i:${i}">
        ${c.tag ? `<p class="cs-card__tag">${esc(c.tag)}</p>` : ''}
        ${c.title ? `<h3 class="cs-card__title">${rich(c.title)}</h3>` : ''}
        ${c.text ? `<div class="cs-card__text">${paragraphs(c.text)}</div>` : ''}
      </li>`,
    )}
  </ul>`,

  image: (b, images) => {
    const img = images[b.image];
    // Small images are shown at their natural (1x) size so they are never upscaled.
    const style = img ? ` style="--w:${Math.round(img.width / 2)}px"` : '';
    return `<figure class="${cx('cs-figure', `cs-figure--${b.size || 'natural'}`, b.tile && 'cs-figure--tile')}"${style}${b.tile ? '' : ' data-reveal'}>
    ${pic(images, b.image, { alt: b.alt || '', sizes: sizesFor(1), imgCls: 'cs-figure__img' })}
    ${b.caption ? `<figcaption class="cs-figure__caption">${esc(b.caption)}</figcaption>` : ''}
  </figure>`;
  },

  gallery: (b, images) => `<div class="cs-gallery" style="--cols:${b.columns || 2}" data-reveal-group>
    ${map(
      b.items,
      (it, i) => `<figure class="cs-figure" data-reveal style="--i:${i}">
        ${pic(images, it.image, { alt: it.alt || '', sizes: sizesFor(b.columns || 2), imgCls: 'cs-figure__img' })}
        ${it.caption ? `<figcaption class="cs-figure__caption">${esc(it.caption)}</figcaption>` : ''}
      </figure>`,
    )}
  </div>`,

  quote: (b) => `<figure class="cs-quote" data-reveal>
    ${b.label ? `<p class="cs-quote__label">${esc(b.label)}</p>` : ''}
    <blockquote><p>${rich(b.text)}</p></blockquote>
    ${b.author ? `<figcaption class="cs-quote__author"><strong>${esc(b.author)}</strong>${b.role ? `<span>${esc(b.role)}</span>` : ''}</figcaption>` : ''}
  </figure>`,

  stats: (b) => `<ul class="cs-stats" data-reveal-group>
    ${map(b.items, (s) => `<li class="cs-stat" data-reveal><span class="cs-stat__value">${esc(s.value)}</span><span class="cs-stat__label">${esc(s.label)}</span></li>`)}
  </ul>`,
};

/** Text with blank lines -> paragraphs, single newlines -> <br>. */
function paragraphs(text) {
  return String(text)
    .split(/\n{2,}/)
    .map((p) => `<p>${rich(p.trim())}</p>`)
    .join('');
}

/**
 * Drop image blocks whose file hasn't been generated yet (e.g. a Figma render
 * still pending) so a missing visual never breaks the build.
 */
function available(blocksList, images, slug) {
  const has = (name) => {
    if (images[name]) return true;
    console.warn(`[case-study] ${slug}: image "${name}" not found in assets — block skipped`);
    return false;
  };
  return blocksList
    .map((b) => (b.type === 'gallery' ? { ...b, items: b.items.filter((it) => has(it.image)) } : b))
    .filter((b) => (b.type === 'image' ? has(b.image) : b.type === 'gallery' ? b.items.length > 0 : true))
    .map((b) => (b.type === 'intro' && b.image && !images[b.image] ? { ...b, image: undefined } : b));
}

export function caseStudy(project, next, images) {
  const cs = { ...project.caseStudy, blocks: available(project.caseStudy.blocks, images, project.slug) };
  return `<article class="case" style="--accent:${esc(cs.accent || '#DAF66E')}" aria-label="${esc(project.name)} case study">
  <nav class="case__crumbs" aria-label="Breadcrumb">
    <a href="/work/" class="case__back"><span aria-hidden="true">←</span> Work</a><span aria-hidden="true"> / </span><span aria-current="page">${esc(project.name)}</span>
  </nav>
  <div class="case__body">
    ${cs.blocks.map((b) => {
      const render = blocks[b.type];
      if (!render) throw new Error(`Unknown case-study block type "${b.type}" in ${project.slug}`);
      return render(b, images);
    }).join('\n')}
  </div>
  <nav class="case__next" aria-label="Next project">
    <p class="cs-label">Next project</p>
    <a href="/work/${esc(next.slug)}/" class="case__next-link">${esc(next.name)} <span aria-hidden="true">→</span></a>
  </nav>
</article>`;
}
