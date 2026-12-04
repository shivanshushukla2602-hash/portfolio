/* The particle sculpture follows the GitHub stats and closing statement. */
(() => {
  const section = document.querySelector('#stats');
  const stage = section.querySelector('.github-teaser-stage');
  const canvas = stage.querySelector('canvas');
  const ink = canvas.getContext('2d');
  if (!ink) return;

  const beats = [...section.querySelectorAll('.github-teaser-beats li')];
  const finale = section.querySelector('.github-teaser-finale');
  const compact = matchMedia('(max-width: 700px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = value => Math.max(0, Math.min(1, value));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = t => t * t * (3 - 2 * t);
  const tau = Math.PI * 2;
  const points = [];
  const layers = Array.from({ length:6 }, () => []);
  let width = 0;
  let height = 0;
  let ratio = 1;
  let visible = false;
  let frame = 0;
  let last = null;
  let dirty = true;
  let assembled = 0;
  let progress = 0;
  let target = 0;

  for (let row = 0; row < 24; row++) {
    for (let col = 0; col < 57; col++) {
      const u = col / 57;
      const v = row / 23;
      const angle = u * tau;
      const turn = v * tau;
      const radius = 1.12 + .27 * Math.cos(turn);
      const knotRadius = .82 + .28 * Math.cos(3 * angle);
      points.push({
        spread: [Math.sin(col * 7 + row), Math.sin(row * 9 + col * 2), Math.cos(col * 9 + row * 4)],
        shapes: [
          [radius * Math.cos(angle), radius * Math.sin(angle), .38 * Math.sin(turn) + .17 * Math.cos(angle * 3)],
          [(u - .5) * 3.18, Math.sin(u * tau + v * 4) * .45 + (v - .5) * .53, (v - .5) * 1.8],
          [
            (knotRadius + .15 * Math.cos(turn)) * Math.cos(2 * angle),
            (knotRadius + .15 * Math.cos(turn)) * Math.sin(2 * angle),
            .43 * Math.sin(3 * angle) + .17 * Math.sin(turn)
          ]
        ]
      });
    }
  }

  function measure() {
    const mobile = compact.matches && !reduced.matches;
    const readingLine = mobile
      ? Math.min(innerHeight * .79, stage.getBoundingClientRect().bottom + innerHeight * .14)
      : innerHeight * .55;
    const [repositories, projects] = beats.map(beat => beat.getBoundingClientRect());
    const offset = mobile ? .24 : .42;
    const milestones = [
      repositories.top + repositories.height * offset,
      projects.top + projects.height * offset,
      finale.getBoundingClientRect().top
    ];
    const from = readingLine > milestones[1] ? 1 : 0;
    target = from + clamp((readingLine - milestones[from]) / Math.max(1, milestones[from + 1] - milestones[from]));
    dirty = false;
  }

  function draw(value, entrance) {
    ink.setTransform(ratio, 0, 0, ratio, 0, 0);
    ink.clearRect(0, 0, width, height);
    const from = Math.min(1, Math.floor(value));
    const t = smooth(value - from);
    const angleX = .67 + .22 * Math.sin(value * 2.6);
    const angleY = -.35 + value * .72;
    const cosX = Math.cos(angleX), sinX = Math.sin(angleX);
    const cosY = Math.cos(angleY), sinY = Math.sin(angleY);
    const scale = Math.min(width * .26, height * .33);
    const dispersal = (1 - entrance) * 1.45 + .25 * Math.sin(t * Math.PI);
    const settle = .72 + entrance * .28;
    for (const layer of layers) layer.length = 0;

    for (const point of points) {
      const a = point.shapes[from], b = point.shapes[from + 1];
      const x = mix(a[0], b[0], t) * settle + point.spread[0] * dispersal;
      const y = mix(a[1], b[1], t) * settle + point.spread[1] * dispersal;
      const z = mix(a[2], b[2], t) * settle + point.spread[2] * dispersal;
      const yawX = x * cosY + z * sinY;
      const yawZ = z * cosY - x * sinY;
      const pitchY = y * cosX - yawZ * sinX;
      const depth = y * sinX + yawZ * cosX;
      const perspective = 4.5 / (4.5 - depth);
      const band = Math.min(5, Math.floor(clamp((depth + 1.4) / 2.8) * 6));
      layers[band].push(width / 2 + yawX * scale * perspective, height / 2 + pitchY * scale * perspective);
    }

    const dotScale = Math.max(.7, Math.min(1.35, scale / 120));
    layers.forEach((layer, i) => {
      const r = (.66 + i * .13) * dotScale;
      ink.fillStyle = 'rgb(231 218 194 / ' + (.19 + i * .14) + ')';
      ink.beginPath();
      for (let p = 0; p < layer.length; p += 2) {
        const x = layer[p], y = layer[p + 1];
        ink.moveTo(x + r, y);
        ink.arc(x, y, r, 0, tau);
      }
      ink.fill();
    });
  }

  function paint(now) {
    frame = 0;
    if (!visible || document.hidden || !width || !height) {
      last = null;
      return;
    }
    if (dirty) measure();
    if (reduced.matches) {
      last = null;
      draw(2, 1);
      return;
    }
    const elapsed = last === null ? 16 : Math.min(48, now - last);
    last = now;
    progress = mix(progress, target, 1 - Math.exp(-elapsed / 125));
    assembled = Math.min(1, assembled + elapsed / 850);
    draw(progress, smooth(assembled));
    if (assembled < 1 || Math.abs(progress - target) > .001) schedule();
    else last = null;
  }

  function schedule() {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(paint);
  }

  function changed() {
    dirty = true;
    schedule();
  }

  const arrivals = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      target.classList.add('is-arriving');
      arrivals.unobserve(target);
    }
  }, { rootMargin:'0px 0px -10% 0px' });
  section.querySelectorAll('.github-teaser-heading, .github-teaser-beats li, .github-teaser-finale')
    .forEach(element => arrivals.observe(element));

  new ResizeObserver(([entry]) => {
    ({ width, height } = entry.contentRect);
    ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    changed();
  }).observe(stage);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && entry.intersectionRatio >= .25;
    if (!visible) last = null;
    changed();
  }, { threshold:[0, .25] }).observe(stage);
  addEventListener('scroll', changed, { passive:true });
  addEventListener('resize', changed, { passive:true });
  reduced.addEventListener('change', changed);
  document.addEventListener('visibilitychange', () => {
    last = null;
    schedule();
  });
})();
