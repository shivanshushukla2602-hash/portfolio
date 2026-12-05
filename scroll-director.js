(() => {
  'use strict';

  const CONFIG = {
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

    const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
    const scenes = sections.map(section => {
      const scene = document.createElement('div');
      scene.className = 'scroll-atmosphere';
      scene.setAttribute('aria-hidden', 'true');
      section.prepend(scene);
      return scene;
    });

    function lightVisibleScenes(y) {
      if (motionPreference.matches) return;
      bounds.forEach(({ top, height }, i) => {
        if (top > y + viewport || top + height < y) return;
        const passage = clamp((y + viewport - top) / (viewport + height));
        const style = scenes[i].style;
        style.setProperty('--light-mix', passage.toFixed(4));
        sections[i].style.setProperty('--scene-progress', passage.toFixed(4));
      });
    }

    let frame = 0;
    let dirty = true;
    let rebase = true;
    let paused = isPaused();
    let previousY = 0;
    let previousTime = 0;
    let viewport, travel, bounds;

    seams.forEach((seam, index) => {
      if (seam) seam.style.setProperty('--seam-from', getComputedStyle(sections[index - 1]).getPropertyValue('--scene-base').trim());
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
      lightVisibleScenes(y);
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
