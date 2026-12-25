/* Use the same reading line for the artwork, links and active chapter. */
(() => {
  const section = document.querySelector('#journey');
  const scene = section.querySelector('.journey-scene');
  const entries = [...section.querySelectorAll('.journal-entry')];
  const links = [...section.querySelectorAll('.journey-index a')];
  const tags = entries.map(entry => entry.querySelector('.journey-tag'));
  const compact = matchMedia('(max-width:760px) and (min-height:481px)');
  const clamp = value => Math.max(0, Math.min(1, value));
  let frame = 0;
  let active = -1;

  function update() {
    frame = 0;
    const view = scene.getBoundingClientRect();
    const line = compact.matches ? view.bottom + (innerHeight - view.bottom) * .39
      : innerHeight <= 480 ? innerHeight * .55 : Math.min(innerHeight * .54, view.top + view.height * .56);
    const tops = tags.map(tag => tag.getBoundingClientRect().top);
    const lower = Math.max(0, tops.findLastIndex(top => top < line));
    const distance = tops[lower + 1] - tops[lower] || innerHeight * .55;
    const amount = clamp((line - tops[lower]) / distance);
    const last = entries.length - 1;
    const position = Math.min(last, lower + clamp((amount - .57) / .4));
    const index = Math.round(position);
    if (index !== active) {
      active = index;
      entries.forEach((entry, i) => {
        entry.classList.toggle('is-current', i === index);
        if (i === index) links[i].setAttribute('aria-current', 'step');
        else links[i].removeAttribute('aria-current');
      });
      scene.dataset.chapter = index;
    }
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
  }, { rootMargin: '0px 0px -6% 0px' });
  entries.forEach(entry => reveals.observe(entry));
  addEventListener('scroll', schedule, {passive:true});
  addEventListener('resize', schedule);
  new ResizeObserver(schedule).observe(section);
  schedule();
})();
