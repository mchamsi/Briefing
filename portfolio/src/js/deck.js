/**
 * Project deck: shuffles the fanned cards (front card lifts, then slides to
 * the back). Auto-shuffles while visible; pauses on hover/focus and is
 * disabled for reduced motion (the button still works, without animation).
 */
export function initDeck(reduceMotion) {
  const deck = document.querySelector('[data-deck]');
  if (!deck) return;
  const items = [...deck.querySelectorAll('[data-deck-item]')];
  let order = items.map((_, i) => i); // order[k] = item index at position k (last = front)
  let busy = false;
  let paused = false;
  let visible = false;

  const apply = () => {
    order.forEach((itemIndex, pos) => {
      const el = items[itemIndex];
      el.style.setProperty('--pos', String(pos));
      // only the front card is in the tab order; it is the "current" project
      el.querySelector('a').tabIndex = pos === order.length - 1 ? 0 : -1;
    });
  };

  const shuffle = () => {
    if (busy) return;
    busy = true;
    const front = items[order[order.length - 1]];
    const finish = () => {
      order = [order[order.length - 1], ...order.slice(0, -1)];
      apply();
      front.classList.remove('is-lift');
      setTimeout(() => (busy = false), reduceMotion ? 0 : 650);
    };
    if (reduceMotion) return finish();
    front.classList.add('is-lift');
    setTimeout(finish, 380);
  };

  deck.querySelector('[data-deck-shuffle]')?.addEventListener('click', shuffle);
  deck.addEventListener('pointerenter', () => (paused = true));
  deck.addEventListener('pointerleave', () => (paused = false));
  deck.addEventListener('focusin', () => (paused = true));
  deck.addEventListener('focusout', () => (paused = false));
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(deck);
  if (!reduceMotion) setInterval(() => visible && !paused && !document.hidden && shuffle(), 2600);
  apply();
}
