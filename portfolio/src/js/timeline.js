/**
 * "How does it work?" timeline: each step's vertical bar fills as the step
 * scrolls past the middle of the viewport (transform: scaleY only).
 */
export function initTimeline(lenis, reduceMotion) {
  if (reduceMotion) return;
  const fills = [...document.querySelectorAll('[data-progress]')];
  let ticking = false;

  const update = () => {
    ticking = false;
    const mid = window.innerHeight * 0.55;
    for (const fill of fills) {
      const bar = fill.parentElement.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (mid - bar.top) / bar.height));
      fill.style.transform = `scaleY(${p.toFixed(4)})`;
    }
  };
  const request = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };

  update();
  if (lenis) lenis.on('scroll', request);
  else addEventListener('scroll', request, { passive: true });
  addEventListener('resize', request, { passive: true });
}
