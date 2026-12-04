(() => {
  'use strict';

  const CONFIG = {
    tones: {
      charcoal: '#0e0e0d', paper: '#e9e1cf', journal: '#111211', github: '#10100f',
      work: '#131310', cream: '#eee2c8', connect: '#111210', footer: '#111210'
    },
    seamHeight: 48,
    readingLine: .5,
    headingDuration: 950,
    headingEasing: 'cubic-bezier(.17,.77,.21,1)'
  };

  const root = document.documentElement;
  const sections = [...document.querySelectorAll('main > section[data-tone], footer[data-tone]')];
  const seams = sections.map(section => section.querySelector(':scope > .scroll-seam'));
  const clamp = value => Math.min(1, Math.max(0, value));

  function isPaused() {
    return document.hidden || root.classList.contains('is-booting') ||
      root.classList.contains('mail-panel-open') || Boolean(document.querySelector('dialog[open]'));
  }

  window.portfolioScrollDirector = Object.freeze({ isPaused });

  function start() {
    root.style.setProperty('--heading-duration', CONFIG.headingDuration + 'ms');
    root.style.setProperty('--heading-easing', CONFIG.headingEasing);
    const headings = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('has-arrived');
        headings.unobserve(entry.target);
      }
    }, { rootMargin: '0px 0px -5%' });
    document.querySelectorAll('.scroll-heading').forEach(heading => headings.observe(heading));

    const clock = document.querySelector('.footer-clock');
    const timeFormat = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit'
    });
    let clockTimer;
    function updateClock() {
      clearTimeout(clockTimer);
      if (document.hidden) return;
      const now = new Date();
      clock.dateTime = now.toISOString();
      clock.textContent = timeFormat.format(now) + ' IST';
      clockTimer = setTimeout(updateClock, 60000 - now.getTime() % 60000);
    }
    document.addEventListener('visibilitychange', updateClock);
    updateClock();

    let frame = 0;
    let dirty = true;
    let rebase = true;
    let paused = isPaused();
    let previousY = 0;
    let previousTime = 0;
    let viewport, travel, bounds;

    seams.forEach((seam, index) => {
      if (seam) seam.style.setProperty('--seam-from', CONFIG.tones[sections[index - 1].dataset.tone]);
    });

    function measure(y) {
      viewport = innerHeight;
      travel = Math.max(0, root.scrollHeight - viewport);
      bounds = sections.map(section => {
        const { top, height } = section.getBoundingClientRect();
        return { top: top + y, height };
      });
      const heights = sections.map((section, i) => seams[i] &&
        Math.min(CONFIG.seamHeight, parseFloat(getComputedStyle(section).paddingTop)));
      seams.forEach((seam, i) => seam?.style.setProperty('--seam-height', heights[i] + 'px'));
      dirty = false;
    }

    function update(now) {
      frame = 0;
      if (isPaused()) return;
      const y = window.scrollY;
      if (dirty) measure(y);
      const velocity = rebase ? 0 : (y - previousY) / Math.max(1, now - previousTime);
      const direction = Math.sign(velocity);
      const line = y + viewport * CONFIG.readingLine;
      const index = y >= travel && travel > 0 ? sections.length - 1 :
        Math.max(0, bounds.findLastIndex(section => section.top <= line));
      const progress = clamp((line - bounds[index].top) / Math.max(1, bounds[index].height));

      root.style.setProperty('--scroll', travel ? clamp(y / travel) : 0);
      root.style.setProperty('--scroll-velocity', velocity);
      root.style.setProperty('--active-index', index);
      previousY = y;
      previousTime = now;
      rebase = false;
      window.dispatchEvent(new CustomEvent('portfolio:section', {
        detail: { id: sections[index].id, index, progress, velocity, direction }
      }));
      if (velocity) schedule(); // Publish zero once scrolling settles.
    }

    function schedule() {
      if (!frame && !paused) frame = requestAnimationFrame(update);
    }

    function invalidate() {
      dirty = true;
      schedule();
    }

    function syncPause() {
      const next = isPaused();
      if (next === paused) return;
      paused = next;
      rebase = true;
      if (paused) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else {
        invalidate();
      }
    }

    const locks = new MutationObserver(syncPause);
    locks.observe(root, { attributes: true, attributeFilter: ['class'] });
    locks.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
    document.addEventListener('visibilitychange', syncPause);
    window.addEventListener('pageshow', () => { rebase = true; invalidate(); });
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', invalidate, { passive: true });
    const sizes = new ResizeObserver(invalidate);
    sections.forEach(section => sizes.observe(section));
    schedule();
  }

  if (root.classList.contains('is-booting')) {
    window.addEventListener('portfolio:ready', start, { once: true });
  } else {
    start();
  }
})();
