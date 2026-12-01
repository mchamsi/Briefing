import { esc, rich, cx, map, pic, svg, label } from './util.js';

/* ------------------------------------------------------------------ Hero */
/** Hero: outlined lettering exported from Figma, masked line reveal on load. */
export function hero(h) {
  const tags = [
    ['branding', 'tag-branding', h.tags[0], 128, 69],
    ['web', 'tag-web', h.tags[1], 140, 62],
    ['art', 'tag-visual-art', h.tags[2], 117, 58],
    ['mobile', 'tag-mobile', h.tags[3], 128, 66],
  ];
  return `<section class="hero" aria-labelledby="hero-title">
  <div class="hero__art">
    <h1 id="hero-title" class="hero__title">
      <span class="sr-only">${esc(h.name)} — ${esc(h.subtitle)}</span>
      <span class="hero__line hero__line--name" aria-hidden="true"><span class="hero__line-inner">${svg('hero-name', { width: 1322, height: 119 })}</span></span>
      <span class="hero__line hero__line--sub" aria-hidden="true"><span class="hero__line-inner">${svg('hero-portfolio', { width: 1056, height: 140 })}</span></span>
    </h1>
    <ul class="hero__tags" aria-label="Disciplines">
      ${map(tags, ([mod, file, text, w, h2], i) => `<li class="hero__tag hero__tag--${mod}" style="--i:${i}">${svg(file, { alt: text, width: w, height: h2 })}</li>`)}
    </ul>
  </div>
  <p class="hero__intro">${rich(h.intro)}</p>
</section>`;
}

/* ----------------------------------------------------------------- About */
export function about(a, images) {
  return `<section id="about" class="about" aria-labelledby="about-title">
  <div class="about__card">
    <div class="about__grid">
      <div class="about__text" data-reveal-group>
        ${label(a.label, 'label--about')}
        <h2 id="about-title" class="about__title" data-reveal>${esc(a.title)}</h2>
        <div class="about__body" data-reveal>${map(a.paragraphs, (p) => (p ? `<p>${rich(p)}</p>` : '<p class="about__spacer" aria-hidden="true"></p>'))}</div>
        <div class="about__skills" data-reveal>
          ${label(a.skillsLabel, 'label--about')}
          <p>${rich(a.skills)}</p>
        </div>
      </div>
      <figure class="about__media" data-reveal>
        ${pic(images, a.photo.image, { alt: a.photo.alt, sizes: '(min-width: 1024px) 26vw, (min-width: 640px) 60vw, 90vw', cls: 'about__photo', imgCls: 'about__photo-img' })}
        <figcaption class="about__quote">${svg('quote-about', { alt: a.quote, width: 255, height: 123 })}</figcaption>
      </figure>
    </div>
  </div>
</section>`;
}

/* ------------------------------------------------------- Projects teaser */
/** Latest projects: an interactive, shuffling deck of the project cards. */
export function projectsTeaser(p, images, allProjects) {
  // Start with Effia on top of the deck, as in the Figma design.
  const front = Math.max(0, allProjects.findIndex((x) => x.slug === 'effia'));
  const projects = [...allProjects.slice(front + 1), ...allProjects.slice(0, front + 1)];
  return `<section id="projects" class="projects-teaser" aria-labelledby="projects-title">
  <div class="projects-teaser__head" data-reveal-group>
    ${label(p.label, 'label--light')}
    <div class="projects-teaser__row">
      <h2 id="projects-title" class="projects-teaser__title" data-reveal>
        <span class="highlight highlight--tilt">${esc(p.highlight)}</span>
        <span class="projects-teaser__title-rest">${esc(p.title)}</span>
      </h2>
      <a href="${esc(p.cta.href)}" class="btn btn--ghost-light" data-reveal>${esc(p.cta.label)}</a>
    </div>
  </div>
  <div class="deck" data-deck data-reveal>
    <ul class="deck__cards" aria-label="Projects">
      ${map(projects, (pr, i) => `<li class="deck__item" style="--pos:${i}" data-deck-item>
        <a href="/work/${esc(pr.slug)}/" class="deck__card" tabindex="${i === projects.length - 1 ? 0 : -1}">
          ${pic(images, pr.card, { alt: '', sizes: '(min-width: 1024px) 300px, 46vw', imgCls: 'deck__img' })}
          <span class="sr-only">${esc(pr.name)} — ${esc(pr.summary)}</span>
        </a>
      </li>`)}
    </ul>
    <button type="button" class="deck__shuffle" data-deck-shuffle>
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>
      Shuffle
    </button>
  </div>
</section>`;
}

/* --------------------------------------------------------------- Pricing */
const emojiSplit = (text) => {
  const m = text.match(/^(\p{Extended_Pictographic}️?)\s*(.*)$/u);
  return m ? `<span class="pack__emoji" aria-hidden="true">${m[1]}</span>${esc(m[2])}` : esc(text);
};

function pack(p, labels) {
  return `<article class="${cx('pack', `pack--${p.color}`, p.featured && 'pack--featured')}" data-reveal>
    ${p.featured ? `<p class="popular-badge"><span class="sr-only">${esc(labels.popular)}</span><span aria-hidden="true">${esc(labels.popular.replace(/\s*\S+$/, ''))} <span class="popular-badge__sel">${esc(labels.popular.split(' ').pop())}</span></span><span class="popular-badge__x" aria-hidden="true"></span></p>` : ''}
    <p class="pack__badge">${esc(p.badge)}</p>
    <h3 class="pack__title">${rich(p.title)}</h3>
    <p class="pack__subtitle">${esc(p.subtitle)}</p>
    <div class="pack__block">
      ${label(labels.includes, 'label--pack')}
      <ul class="pack__list">${map(p.includes, (i) => `<li>${emojiSplit(i)}</li>`)}</ul>
    </div>
    <div class="pack__block">
      ${label(labels.ideal, 'label--pack')}
      <p class="pack__ideal">${esc(p.ideal)}</p>
    </div>
    <p class="pack__price">${esc(p.price)}</p>
  </article>`;
}

export function pricing(pr, { headingLevel = 2, id = 'pricing' } = {}) {
  const h = `h${headingLevel}`;
  const labels = { popular: pr.popularLabel, includes: pr.includesLabel, ideal: pr.idealLabel };
  return `<section id="${id}" class="pricing" aria-labelledby="${id}-title">
  <div class="pricing__inner">
    <div class="pricing__head" data-reveal-group>
      <${h} id="${id}-title" class="pricing__title" data-reveal>${rich(pr.title)}</${h}>
      <p class="pricing__intro" data-reveal>${rich(pr.intro)}</p>
    </div>
    <div class="pricing__grid" data-reveal-group>${map(pr.packs, (p) => pack(p, labels))}</div>
    <div class="cta-block" data-reveal>
      <a href="${esc(pr.cta.href)}" class="btn btn--dark btn--bare">${esc(pr.cta.label)}</a>
      <p class="cta-block__note">${esc(pr.cta.note)}</p>
    </div>
  </div>
</section>`;
}

/* --------------------------------------------------------------- Process */
export function process(p) {
  return `<section id="process" class="process" aria-labelledby="process-title">
  <div class="process__inner">
    <div class="process__aside">
      <div class="process__sticky" data-reveal-group>
        ${label(p.label, 'label--dark')}
        <div class="process__heading" data-reveal>
          <h2 id="process-title" class="process__title">${rich(p.title)}</h2>
          <p class="process__quote">${svg('quote-process', { alt: p.quote, width: 206, height: 129 })}</p>
        </div>
      </div>
    </div>
    <ol class="timeline">
      ${map(
        p.steps,
        (s, i) => `<li class="timeline__row" data-reveal>
        <div class="timeline__rail" aria-hidden="true">
          <span class="timeline__num">${String(i + 1).padStart(2, '0')}</span>
          <span class="timeline__bar"><span class="timeline__fill" data-progress></span></span>
        </div>
        <div class="timeline__text">
          ${label(s.label, 'label--dark')}
          <h3 class="timeline__title"><span class="sr-only">Step ${i + 1}: </span>${esc(s.title)}</h3>
          <p class="timeline__body">${esc(s.text)}</p>
        </div>
      </li>`,
      )}
    </ol>
  </div>
</section>`;
}

/* ---------------------------------------------------------- Testimonials */
export function testimonials(t, cta, images) {
  const quote = (q, side) => `<figure class="${cx('testimonial', `testimonial--${side}`)}" data-reveal>
      <blockquote class="testimonial__quote"><p>“${esc(q.quote)}”</p></blockquote>
      <figcaption class="testimonial__author">
        ${pic(images, q.avatar, { alt: '', sizes: '44px', cls: 'testimonial__avatar', imgCls: 'testimonial__avatar-img' })}
        <span><span class="testimonial__name">[ ${esc(q.name)} ]</span><span class="testimonial__role">${esc(q.role)}</span></span>
      </figcaption>
    </figure>`;
  return `<section id="testimonials" class="testimonials" aria-labelledby="testimonials-title">
  <div class="testimonials__inner">
    ${quote(t.items[0], 'left')}
    <div class="testimonials__center" data-reveal-group>
      ${label(t.label, 'label--light label--center')}
      <h2 id="testimonials-title" class="testimonials__title" data-reveal>
        <span class="testimonials__count">${esc(t.count)}</span>
        <span class="highlight highlight--tilt testimonials__highlight">${esc(t.highlight)}</span>
      </h2>
      <div class="cta-block" data-reveal>
        <a href="${esc(cta.href)}" class="btn btn--dark">${esc(cta.label)}</a>
        <p class="cta-block__note">${esc(cta.note.replace('Free call', 'Free discovery call'))}</p>
      </div>
    </div>
    ${quote(t.items[1], 'right')}
  </div>
</section>`;
}
