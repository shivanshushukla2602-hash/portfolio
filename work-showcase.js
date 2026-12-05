/* Native vertical scroll steers five screens through a shared 3D stage. */
(() => {
  if (!('IntersectionObserver' in window)) return;

  const gallery = document.querySelector('.work-gallery');
  const stage = gallery.querySelector('.work-stage');
  const stack = stage.querySelector('.work-stage-screens');
  const caption = stage.querySelector('.work-stage-name');
  const scenes = [...gallery.querySelectorAll('.work-scene')];
  const indexLinks = [...document.querySelectorAll('.work-directory a')];
  const headings = scenes.map(scene => scene.querySelector('h3').textContent.trim());
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 760px)');
  const clamp = (value, min=0, max=1) => Math.max(min, Math.min(max, value));
  let screens = [];
  let frame = 0;
  let visible = false;
  let needsMeasure = true;
  let position = 0;
  let target = 0;
  let active = -1;
  let last = null;

  function buildStage() {
    if (screens.length) return;
    screens = scenes.map(scene => scene.querySelector('.work-screen').cloneNode(true));
    for (const screen of screens) screen.querySelector('img').alt = '';
    stack.append(...screens);
    gallery.classList.add('work-stage-ready');
  }

  function measure() {
    const stageBox = stage.getBoundingClientRect();
    const line = compact.matches
      ? clamp(stageBox.bottom + 45, innerHeight * .47, innerHeight * .79)
      : innerHeight * .54;
    const anchors = scenes.map(scene => {
      const bounds = scene.getBoundingClientRect();
      return bounds.top + bounds.height * (compact.matches ? .21 : .45);
    });
    let index = 0;
    while (index < anchors.length - 2 && anchors[index+1] < line) index++;
    const fraction = clamp((line - anchors[index]) / Math.max(1, anchors[index+1] - anchors[index]));
    const eased = clamp((fraction - .17) / .66);
    target = index + eased * eased * (3 - 2 * eased);
    needsMeasure = false;
  }

  function draw() {
    const index = Math.round(position);
    if (index !== active) {
      active = index;
      caption.textContent = headings[index];
      for (const link of indexLinks) {
        if (link.hash === '#' + scenes[index].id) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      }
    }
    stage.style.setProperty('--stage-progress', (position / (screens.length - 1)).toFixed(4));

    for (const [i, screen] of screens.entries()) {
      const offset = i - position;
      const distance = Math.abs(offset);
      const depth = Math.min(distance, 1.5);
      const direction = Math.sign(offset);
      const spread = clamp(distance, 0, 1);
      // The incoming screen swings forward as the outgoing one recedes.
      const x = direction * (compact.matches ? 29 : 39) * depth;
      const y = direction * 9 * depth;
      const z = 32 - depth * 300;
      const yaw = direction * -44 * spread;
      const pitch = -3 + 16 * spread;
      const scale = 1 - depth * .11;
      const opacity = 1 - clamp((distance - .37) / .64);
      screen.style.transform =
        `translate3d(${x}%, ${y}%, ${z}px) rotateX(${pitch}deg) rotateY(${yaw}deg) scale(${scale})`;
      screen.style.opacity = opacity.toFixed(3);
      screen.style.visibility = opacity ? 'visible' : 'hidden';
      screen.style.setProperty('--stage-screen-glint', (Math.sin(spread * Math.PI) * .43).toFixed(3));
      screen.style.setProperty('--screen-light-x', (50 - clamp(offset, -1, 1) * 56).toFixed(1) + '%');
    }
  }

  function render(now) {
    frame = 0;
    if (!visible || reduced.matches || document.hidden) {
      last = null;
      return;
    }
    if (needsMeasure) measure();
    const elapsed = last === null ? 16 : Math.min(50, now - last);
    last = now;
    position += (target - position) * (1 - Math.exp(-elapsed / 90));
    if (Math.abs(position - target) < .003) position = target;
    draw();
    if (position !== target) schedule();
    else last = null;
  }

  function schedule() {
    if (!frame && visible && !reduced.matches && !document.hidden) frame = requestAnimationFrame(render);
  }

  function changed() {
    needsMeasure = true;
    schedule();
  }

  function configure() {
    if (reduced.matches) {
      for (const link of indexLinks) link.removeAttribute('aria-current');
      active = -1;
      return;
    }
    buildStage();
    measure();
    position = target;
    draw();
  }

  configure();
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) last = null;
    changed();
  }, { rootMargin:'100px 0px' }).observe(gallery);

  const arrivals = new IntersectionObserver(entries => {
    for (const { target:scene, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      if (!reduced.matches) scene.classList.add('work-arrived');
      arrivals.unobserve(scene);
    }
  }, { threshold:.23 });
  scenes.forEach(scene => arrivals.observe(scene));

  addEventListener('scroll', changed, { passive:true });
  addEventListener('resize', changed, { passive:true });
  new ResizeObserver(changed).observe(gallery);
  reduced.addEventListener('change', configure);
  document.addEventListener('visibilitychange', () => {
    last = null;
    changed();
  });
})();
