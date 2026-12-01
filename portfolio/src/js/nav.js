/**
 * Sticky navigation:
 * - `.is-scrolled` once the page has scrolled (stronger blur, shadow, smaller logo)
 * - mobile menu toggle (Escape and outside click close it)
 * - active-section indicator on the home page (About / Pricing)
 */
export function initNav(lenis) {
  const nav = document.querySelector('[data-nav]');
  if (!nav) return;

  // Scrolled state
  const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 8);
  onScroll();
  if (lenis) lenis.on('scroll', onScroll);
  else addEventListener('scroll', onScroll, { passive: true });

  // Mobile menu
  const toggle = nav.querySelector('[data-nav-toggle]');
  const setOpen = (open) => {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
  };
  toggle?.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) {
      setOpen(false);
      toggle.focus();
    }
  });
  document.addEventListener('click', (e) => {
    if (nav.classList.contains('is-open') && !nav.contains(e.target)) setOpen(false);
  });
  nav.querySelectorAll('.nav-link').forEach((a) => a.addEventListener('click', () => setOpen(false)));

  // Active section indicator (home page only: sections mapped to nav ids)
  if (document.body.dataset.page !== 'home') return;
  const links = Object.fromEntries([...nav.querySelectorAll('[data-nav-link]')].map((a) => [a.dataset.navLink, a]));
  const sections = [
    ['about', document.querySelector('.hero')],
    ['about', document.getElementById('about')],
    ['work', document.getElementById('projects')],
    ['pricing', document.getElementById('pricing')],
    ['pricing', document.getElementById('process')],
    ['pricing', document.getElementById('testimonials')],
    ['contact', document.getElementById('footer')],
  ].filter(([, el]) => el);
  const visible = new Map();
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => visible.set(e.target, e.isIntersecting));
      const current = sections.find(([, el]) => visible.get(el));
      if (!current) return;
      Object.entries(links).forEach(([id, a]) => (id === current[0] ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')));
    },
    { rootMargin: '-45% 0px -50% 0px' },
  );
  sections.forEach(([, el]) => io.observe(el));
}
