import { esc, rich, map, pic, svg } from './util.js';
import { layout, personSchema } from './layout.js';
import { hero, about, projectsTeaser, pricing, process, testimonials } from './sections.js';
import { caseStudy } from './case.js';

/* Home */
export function home({ content, images }) {
  const h = content.home;
  return layout({
    content,
    page: 'home',
    active: 'about',
    path: '/',
    jsonLd: personSchema(content, images),
    bodyClass: 'bg-ink',
    main: [
      hero(h.hero),
      about(h.about, images),
      projectsTeaser(h.projects, images, content.projects),
      pricing(content.pricing),
      process(h.process),
      testimonials(h.testimonials, content.pricing.cta, images),
    ].join('\n'),
  });
}

/* Work — grid of all projects */
export function work({ content, images }) {
  const w = content.work;
  const card = (p, i) => `<li class="work-grid__item" data-reveal style="--i:${i % 3}">
      <a href="/work/${esc(p.slug)}/" class="project-card">
        ${pic(images, p.card, { alt: '', sizes: '(min-width: 1024px) 28vw, (min-width: 640px) 46vw, 92vw', cls: 'project-card__pic', imgCls: 'project-card__img', eager: i < 3, priority: i === 0 })}
        <span class="sr-only">${esc(p.name)} — ${esc(p.summary)}</span>
      </a>
    </li>`;
  return layout({
    content,
    page: 'work',
    active: 'work',
    path: '/work/',
    title: w.title,
    description: `${w.subtitle} by ${content.site.name}: ${content.projects.map((p) => p.name).join(', ')}.`,
    bodyClass: 'bg-night',
    main: `<section class="work" aria-labelledby="work-title">
  <div class="work__head">
    <h1 id="work-title" class="work__title">${esc(w.title)}</h1>
    <p class="work__subtitle">${esc(w.subtitle)}</p>
  </div>
  <ul class="work-grid" data-reveal-group>${map(content.projects, card)}</ul>
</section>`,
  });
}

/* Pricing */
export function pricingPage({ content }) {
  return layout({
    content,
    page: 'pricing',
    active: 'pricing',
    path: '/pricing/',
    title: 'Pricing',
    description: `Branding and web design packs by ${content.site.name}: ${content.pricing.packs.map((p) => `${p.badge} (${p.price.toLowerCase()})`).join(', ')}.`,
    bodyClass: 'bg-black',
    footer: false, // the Figma pricing frame has no footer
    main: pricing(content.pricing, { headingLevel: 1, id: 'pricing-page' }),
  });
}

/* Contact */
export function contactPage({ content }) {
  const c = content.contactPage;
  const f = c.fields;
  const field = (id, inner, help = '') => `<div class="field" data-field>
        <label for="f-${id}" class="field__label">${esc(f[id].label)}</label>
        ${inner}
        <p class="field__error" id="f-${id}-error" data-error hidden></p>${help}
      </div>`;
  return layout({
    content,
    page: 'contact',
    active: 'contact',
    path: '/contact/',
    title: 'Contact',
    description: c.intro,
    bodyClass: 'bg-paper',
    footer: false, // the Figma contact frame has no footer
    main: `<section class="contact" aria-labelledby="contact-title">
  <div class="contact__inner">
    <div class="contact__intro" data-reveal-group>
      <h1 id="contact-title" class="contact__title" data-reveal>
        <span class="contact__title-top">${esc(c.titleTop)}</span>
        <span class="highlight contact__highlight">${esc(c.titleHighlight)}</span>
      </h1>
      <p class="contact__lead" data-reveal>${esc(c.intro)}</p>
      <a href="${esc(content.contact.bookingUrl)}" class="btn btn--outline contact__book" data-reveal>${esc(c.bookLabel)}</a>
    </div>
    <form class="contact-form" data-contact-form novalidate
      action="${content.contact.formspreeId ? `https://formspree.io/f/${esc(content.contact.formspreeId)}` : `mailto:${esc(content.contact.email)}`}"
      method="POST" data-mailto="${esc(content.contact.email)}"
      data-success="${esc(c.successMessage)}" data-error-message="${esc(c.errorMessage)}" data-sending="${esc(c.sendingLabel)}">
      ${field('name', `<input class="field__input" id="f-name" name="name" type="text" autocomplete="name" required minlength="2" maxlength="120" placeholder="${esc(f.name.placeholder)}" aria-describedby="f-name-error">`)}
      ${field('email', `<input class="field__input" id="f-email" name="email" type="email" autocomplete="email" required maxlength="200" placeholder="${esc(f.email.placeholder)}" aria-describedby="f-email-error">`)}
      ${field('project', `<div class="field__select-wrap"><select class="field__input field__select" id="f-project" name="project" aria-describedby="f-project-error">${map(f.project.options, (o) => `<option>${esc(o)}</option>`)}</select>${svg('icon-chevron', { cls: 'field__chevron', width: 16, height: 10 })}</div>`)}
      ${field('message', `<textarea class="field__input field__textarea" id="f-message" name="message" required minlength="10" maxlength="5000" placeholder="${esc(f.message.placeholder)}" aria-describedby="f-message-error"></textarea>`)}
      <div class="contact-form__hp" aria-hidden="true"><label>Leave empty<input type="text" name="_gotcha" tabindex="-1" autocomplete="off"></label></div>
      <div class="contact-form__actions">
        <button type="submit" class="btn btn--solid" data-submit>${esc(c.submitLabel)}</button>
        <p class="contact-form__status" role="status" aria-live="polite" data-status></p>
      </div>
    </form>
  </div>
</section>`,
  });
}

/* 404 */
export function notFound({ content }) {
  const n = content.notFound;
  return layout({
    content,
    page: '404',
    path: '/404',
    title: n.title,
    description: n.text,
    bodyClass: 'bg-ink',
    main: `<section class="not-found" aria-labelledby="nf-title">
  <p class="not-found__code" aria-hidden="true">404</p>
  <h1 id="nf-title" class="not-found__title">${esc(n.title)}</h1>
  <p class="not-found__text">${rich(n.text)}</p>
  <a href="${esc(n.cta.href)}" class="btn btn--ghost-light">${esc(n.cta.label)}</a>
</section>`,
  });
}

/* Case study */
export function casePage({ content, images }, slug) {
  const index = content.projects.findIndex((p) => p.slug === slug);
  const project = content.projects[index];
  if (!project?.caseStudy) throw new Error(`No case study for "${slug}"`);
  const next = content.projects[(index + 1) % content.projects.length];
  return layout({
    content,
    page: 'case',
    active: 'work',
    path: `/work/${slug}/`,
    title: project.caseStudy.seoTitle || project.name,
    description: project.caseStudy.description || project.summary,
    bodyClass: 'bg-night',
    main: caseStudy(project, next, images),
  });
}
