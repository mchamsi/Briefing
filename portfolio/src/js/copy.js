/** Copy-to-clipboard buttons ([data-copy]) with a toast confirmation. */
export function initCopy() {
  const toast = document.querySelector('[data-toast]');
  let timer;

  const show = (message) => {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(timer);
    timer = setTimeout(() => {
      toast.classList.remove('is-visible');
      setTimeout(() => (toast.textContent = ''), 400);
    }, 2200);
  };

  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const text = btn.dataset.copy;
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        // Fallback for browsers without async clipboard permission.
        const ta = Object.assign(document.createElement('textarea'), { value: text });
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;opacity:0';
        document.body.append(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      show(btn.dataset.copiedLabel || 'Copied');
    });
  });
}
