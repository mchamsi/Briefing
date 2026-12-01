/**
 * Site behaviour. Everything degrades gracefully: without JS the site is a
 * complete static document; with reduced motion, smooth scroll and reveal
 * animations are skipped.
 */
import { initNav } from './nav.js';
import { initReveal } from './reveal.js';
import { initCopy } from './copy.js';

const reduceMotion = document.documentElement.classList.contains('reduced-motion');

async function initSmoothScroll() {
  if (reduceMotion) return null;
  const { default: Lenis } = await import('lenis');
  // anchors: smooth-glide to in-page #links, offset by the fixed nav height.
  const navH = document.querySelector('[data-nav]')?.offsetHeight ?? 74;
  return new Lenis({ autoRaf: true, anchors: { offset: -navH - 16 }, lerp: 0.1, wheelMultiplier: 1 });
}

/** Fade the page out briefly before following an internal link. */
function initPageLeave() {
  if (reduceMotion) return;
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.target || a.hasAttribute('download')) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || (url.pathname === location.pathname && url.hash)) return;
    e.preventDefault();
    document.body.classList.add('is-leaving');
    setTimeout(() => (location.href = url.href), 180);
  });
  // Restore when navigating back from the bfcache.
  addEventListener('pageshow', () => document.body.classList.remove('is-leaving'));
}

async function main() {
  initReveal(); // first: content in the initial viewport must not wait for Lenis to load
  const lenis = await initSmoothScroll();
  initNav(lenis);
  initCopy();
  initPageLeave();

  if (document.querySelector('[data-progress]')) {
    const { initTimeline } = await import('./timeline.js');
    initTimeline(lenis, reduceMotion);
  }
  if (document.querySelector('[data-deck]')) {
    const { initDeck } = await import('./deck.js');
    initDeck(reduceMotion);
  }
  if (document.querySelector('[data-contact-form]')) {
    const { initContactForm } = await import('./contact-form.js');
    initContactForm();
  }
}

main();
