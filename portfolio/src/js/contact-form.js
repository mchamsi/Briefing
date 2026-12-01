/**
 * Contact form: client-side validation, then POST to Formspree (JSON).
 * If no Formspree ID is set in content.json, the form falls back to opening
 * the visitor's email app with the message pre-filled (mailto:).
 */
const MESSAGES = {
  valueMissing: 'This field is required.',
  typeMismatch: 'Please enter a valid email address.',
  tooShort: (el) => `Please enter at least ${el.minLength} characters.`,
};

function errorFor(el) {
  const v = el.validity;
  if (v.valid) return '';
  if (v.valueMissing) return MESSAGES.valueMissing;
  if (v.typeMismatch) return MESSAGES.typeMismatch;
  if (v.tooShort) return MESSAGES.tooShort(el);
  return el.validationMessage;
}

function showError(el) {
  const field = el.closest('[data-field]');
  const out = field?.querySelector('[data-error]');
  const msg = errorFor(el);
  if (!field || !out) return !msg;
  field.toggleAttribute('data-invalid', Boolean(msg));
  el.setAttribute('aria-invalid', String(Boolean(msg)));
  out.textContent = msg;
  out.hidden = !msg;
  return !msg;
}

export function initContactForm() {
  const form = document.querySelector('[data-contact-form]');
  const status = form.querySelector('[data-status]');
  const submit = form.querySelector('[data-submit]');
  const fields = [...form.querySelectorAll('input:not([name="_gotcha"]), textarea, select')];
  const submitLabel = submit.textContent;

  const setStatus = (state, text) => {
    status.dataset.state = state;
    status.textContent = text;
  };

  // Validate on blur, re-validate on input once a field has an error.
  fields.forEach((el) => {
    el.addEventListener('blur', () => el.value && showError(el));
    el.addEventListener('input', () => el.closest('[data-field]')?.hasAttribute('data-invalid') && showError(el));
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const results = fields.map(showError);
    if (results.includes(false)) {
      fields[results.indexOf(false)].focus();
      setStatus('error', 'Please check the highlighted fields.');
      return;
    }
    const data = new FormData(form);
    if (data.get('_gotcha')) return; // spam bot

    // No Formspree configured: open the email client instead.
    if (form.action.startsWith('mailto:')) {
      const subject = `New project enquiry — ${data.get('project')}`;
      const body = `${data.get('message')}\n\n${data.get('name')}\n${data.get('email')}`;
      location.href = `mailto:${form.dataset.mailto}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      setStatus('success', 'Your email app should open with your message ready to send.');
      return;
    }

    submit.disabled = true;
    submit.textContent = form.dataset.sending;
    setStatus('pending', '');
    try {
      const res = await fetch(form.action, {
        method: 'POST',
        body: data,
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      form.reset();
      setStatus('success', form.dataset.success);
    } catch {
      setStatus('error', form.dataset.errorMessage);
    } finally {
      submit.disabled = false;
      submit.textContent = submitLabel;
    }
  });
}
