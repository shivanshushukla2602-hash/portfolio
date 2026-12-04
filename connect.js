(() => {
  const triggers = document.querySelectorAll('#emailCard, [data-open-mail]');
  const panel = document.querySelector('#mailPanel');
  const form = document.querySelector('#mailPanelForm');
  const status = document.querySelector('#mailPanelStatus');
  const send = document.querySelector('#mailPanelSend');
  const root = document.documentElement;
  let scrollPosition = 0;
  let returnFocus;
  let pending = false;
  let retry;

  if (typeof panel.showModal !== 'function') return;
  for (const trigger of triggers) {
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (panel.open) return;

      returnFocus = trigger;
      scrollPosition = window.scrollY;
      root.style.setProperty('--mail-page-offset', -scrollPosition + 'px');
      root.classList.add('mail-panel-open');
      panel.showModal();
    });
  }

  panel.addEventListener('close', () => {
    root.classList.remove('mail-panel-open');
    root.style.removeProperty('--mail-page-offset');
    window.scrollTo({ top:scrollPosition, behavior:'instant' });
    returnFocus?.focus({ preventScroll:true });
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (pending) return;
    const data = Object.fromEntries(new FormData(form));
    if (!data.message.trim()) {
      status.textContent = 'Write a message before sending.';
      form.elements.message.focus();
      return;
    }

    const draft = JSON.stringify(data);
    if (!retry || retry.draft !== draft) retry = { draft, id:crypto.randomUUID() };
    pending = true;
    send.disabled = true;
    send.textContent = 'Sending…';
    for (const field of form.querySelectorAll('input, textarea')) field.readOnly = true;
    status.textContent = '';

    try {
      const response = await fetch(form.action, {
        method:'POST',
        headers:{ 'Content-Type':'application/json' },
        body:JSON.stringify({ ...data, id:retry.id })
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.ok) {
        status.textContent = result?.error || 'Email delivery is unavailable. Your draft is still here.';
        return;
      }
      form.reset();
      retry = undefined;
      status.textContent = 'Message sent.';
    } catch {
      status.textContent = 'Sending couldn’t be confirmed. Your draft is still here.';
    } finally {
      pending = false;
      send.disabled = false;
      send.textContent = 'Send';
      for (const field of form.querySelectorAll('input, textarea')) field.readOnly = false;
    }
  });
})();
