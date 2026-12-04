/* Tie each visual to its chapter's position on the reading line. */
(() => {
  const section = document.querySelector('#journey');
  const scene = section.querySelector('.journey-scene');
  const entries = [...section.querySelectorAll('.journal-entry')];
  const compact = matchMedia('(max-width: 760px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = value => Math.max(0, Math.min(1, value));
  let frame = 0;
  let active = -1;

  function update() {
    frame = 0;
    const sceneRect = scene.getBoundingClientRect();
    const readingLine = compact.matches && !reduced.matches
      ? Math.min(innerHeight * .76, sceneRect.bottom + 42)
      : innerHeight * .55;
    const headings = entries.map(entry => entry.getBoundingClientRect().top + entry.querySelector('h3').offsetTop);
    const index = Math.max(0, headings.findLastIndex(top => top <= readingLine));
    const next = Math.min(index + 1, entries.length - 1);
    const distance = index === next ? innerHeight * .65 : headings[next] - headings[index];
    const fraction = clamp((readingLine - headings[index]) / distance);

    if (index !== active) {
      active = index;
      section.dataset.chapter = index;
    }
    section.style.setProperty('--art-drift', fraction.toFixed(4));
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  const reveals = new IntersectionObserver(items => {
    for (const { target, isIntersecting } of items) {
      if (!isIntersecting) continue;
      target.classList.add('is-revealed');
      reveals.unobserve(target);
    }
  }, { rootMargin: '0px 0px -10% 0px' });
  entries.forEach(entry => reveals.observe(entry));

  update();
  section.classList.add('scene-ready');
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule);
  new ResizeObserver(schedule).observe(section);
  reduced.addEventListener('change', schedule);
})();
