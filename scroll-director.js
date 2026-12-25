(() => {
  'use strict';

  const CONFIG = {
    paperStops: {
      charcoal: [242, 233, 216], paper: [250, 247, 239], journal: [225, 212, 190],
      github: [246, 240, 228], work: [224, 210, 187], cream: [249, 244, 233],
      connect: [229, 216, 194], footer: [242, 233, 216]
    },
    readingLine: .5,
    headingDuration: 950,
    headingEasing: 'cubic-bezier(.17,.77,.21,1)'
  };

  const root = document.documentElement;
  const sections = [...document.querySelectorAll('main > section[data-tone], footer[data-tone]')];
  const paperColors = sections.map(section => CONFIG.paperStops[section.dataset.tone]);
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

    const clocks = document.querySelectorAll('.footer-clock, .about-clock');
    const timeFormat = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit'
    });
    let clockTimer;
    function updateClock() {
      clearTimeout(clockTimer);
      if (document.hidden) return;
      const now = new Date();
      const localTime = timeFormat.format(now) + ' IST';
      clocks.forEach(clock => {
        clock.dateTime = now.toISOString();
        clock.textContent = localTime;
      });
      clockTimer = setTimeout(updateClock, 60000 - now.getTime() % 60000);
    }
    document.addEventListener('visibilitychange', updateClock);
    updateClock();

    const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
    function paintScrollColor(y) {
      if (motionPreference.matches) return;
      const line = y + viewport * CONFIG.readingLine;
      const next = colorAnchors.findIndex(anchor => anchor > line);
      const from = Math.max(0, next < 0 ? colorAnchors.length - 1 : next - 1);
      const to = next < 0 ? from : next;
      const range = colorAnchors[to] - colorAnchors[from];
      const amount = range > 0 ? clamp((line - colorAnchors[from]) / range) : 0;
      const eased = amount * amount * (3 - 2 * amount);
      const channels = paperColors[from].map((start, channel) =>
        (start + (paperColors[to][channel] - start) * eased).toFixed(2));
      root.style.setProperty('--page-paper', `rgb(${channels.join(' ')})`);

      bounds.forEach(({ top, height }, index) => {
        if (top > y + viewport || top + height < y) return;
        const passage = clamp((y + viewport - top) / (viewport + height));
        sections[index].style.setProperty('--scene-progress', passage.toFixed(4));
      });
    }

    let frame = 0;
    let dirty = true;
    let rebase = true;
    let paused = isPaused();
    let previousY = 0;
    let previousTime = 0;
    let viewport, travel, bounds, colorAnchors;

    function measure(y) {
      viewport = innerHeight;
      travel = Math.max(0, root.scrollHeight - viewport);
      bounds = sections.map(section => {
        const { top, height } = section.getBoundingClientRect();
        return { top: top + y, height };
      });
      colorAnchors = bounds.map(({ top, height }, index) => {
        if (index === 0) return viewport * CONFIG.readingLine;
        if (index === bounds.length - 1) return travel + viewport * CONFIG.readingLine;
        return Math.min(travel + viewport * CONFIG.readingLine, top + Math.min(height / 2, viewport * .55));
      });
      dirty = false;
    }

    function update(now) {
      frame = 0;
      if (isPaused()) return;
      const y = window.scrollY;
      if (dirty) measure(y);
      paintScrollColor(y);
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
    motionPreference.addEventListener('change', invalidate);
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
