/* Open in the contact chapter and reverse the same fold on either exit. */
(() => {
  const section = document.querySelector('#connect');
  const stage = section?.querySelector('.connect-stage');
  if (!stage) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = value => Math.max(0, Math.min(1, value));
  const smooth = t => t * t * (3 - 2 * t);
  const duration = 540;
  let frame = 0;
  let elapsed = 0;
  let target = 0;
  let last = null;
  let needsMeasure = true;

  function measure() {
    if (document.documentElement.classList.contains('mail-panel-open')) {
      needsMeasure = false;
      return;
    }
    const viewport = window.innerHeight;
    const readingLine = viewport * .63;
    const bounds = section.getBoundingClientRect();
    if (bounds.top > readingLine || bounds.bottom <= readingLine) {
      target = 0;
    } else if (target === 0) {
      const envelope = stage.getBoundingClientRect();
      // On phones the heading can arrive before the envelope. Wait until it's visible.
      if (envelope.top < viewport * .86 && envelope.bottom > viewport * .13) target = duration;
    }
    needsMeasure = false;
  }

  function paint(now) {
    frame = 0;
    if (reduced.matches || document.hidden) {
      last = null;
      return;
    }
    if (needsMeasure) measure();
    if (elapsed === target) {
      last = null;
      return;
    }

    const delta = last === null ? 16 : Math.min(48, now - last);
    elapsed += Math.sign(target - elapsed) * Math.min(delta, Math.abs(target - elapsed));
    last = now;
    const unfold = smooth(clamp(elapsed / 275));
    const lift = smooth(clamp((elapsed - 172) / (duration - 172)));
    stage.style.setProperty('--letter-fold', (unfold * 180).toFixed(2) + 'deg');
    stage.style.setProperty('--letter-lid-layer', unfold >= .5 ? '0' : '3');
    // A restrained rise keeps the letter legible without covering the chapter title.
    stage.style.setProperty('--letter-rise', (-lift * 27).toFixed(2) + '%');

    if (elapsed !== target) schedule();
    else last = null;
  }

  function schedule() {
    if (!frame && !reduced.matches && !document.hidden) frame = requestAnimationFrame(paint);
  }

  function changed() {
    needsMeasure = true;
    schedule();
  }

  function configure() {
    stage.classList.toggle('connect-animated', !reduced.matches);
    changed();
  }

  configure();
  window.addEventListener('scroll', changed, { passive:true });
  window.addEventListener('resize', changed, { passive:true });
  window.addEventListener('load', changed, { once:true });
  reduced.addEventListener('change', configure);
  document.querySelector('#mailPanel')?.addEventListener('close', changed);
  document.addEventListener('visibilitychange', () => {
    last = null;
    changed();
  });
})();
