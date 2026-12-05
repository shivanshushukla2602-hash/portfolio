/* An illustrative GitHub activity grid rises into relief as the stats scroll by. */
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
  const levels = [
    '01012131210',
    '10213242121',
    '01124332132',
    '12132413242',
    '01324122312',
    '12213243221',
    '01021213120'
  ];
  // The sample activity levels are illustrative.
  const tiles = levels.flatMap((row, day) => Array.from(row, (level, week) => ({
    x: (week - 5) * 32,
    z: (day - 3) * 32,
    level: Number(level),
    delay: week * .042 + day * .018
  })));
  const surfaces = [
    ['#eee5d4', '#d5c6ad', '#c8b9a1'],
    ['#dfd0b6', '#c2ae90', '#ac9679'],
    ['#cbb593', '#a68c6b', '#8b7257'],
    ['#947a5d', '#735b43', '#5f4a38'],
    ['#484036', '#332d25', '#231f1a']
  ];
  let width = 0;
  let height = 0;
  let ratio = 1;
  let visible = false;
  let frame = 0;
  let last = null;
  let dirty = true;
  let progress = 0;
  let target = 0;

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
    const passage = clamp((readingLine - milestones[from]) / Math.max(1, milestones[from + 1] - milestones[from]));
    target = from + smooth(clamp((passage - .18) / .72));
    dirty = false;
  }

  function face(points, color) {
    ink.beginPath();
    ink.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) ink.lineTo(...points[i]);
    ink.closePath();
    ink.fillStyle = color;
    ink.fill();
  }

  function draw(value) {
    ink.setTransform(ratio, 0, 0, ratio, 0, 0);
    ink.clearRect(0, 0, width, height);
    const scale = Math.min((width - 22) / 456, (height - 16) / 310);
    if (scale <= 0) return;

    const progress = clamp(value / 2);
    const yaw = mix(.48, .70, progress);
    const pitch = mix(.54, .60, progress);
    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    const depth = ({ x, z }) => x * sin + z * cos;
    const project = (x, z, y) => [x * cos - z * sin, (x * sin + z * cos) * pitch - y];
    const ordered = [...tiles].sort((a, b) => depth(a) - depth(b));

    ink.save();
    ink.translate(width * .5, height * .55);
    ink.scale(scale, scale);

    // A soft contact shadow supplies depth without enclosing the artwork in a panel.
    ink.save();
    ink.translate(1, 30);
    ink.scale(1, .36);
    const shadow = ink.createRadialGradient(0, 0, 18, 0, 0, 205);
    shadow.addColorStop(0, '#3d2c2240');
    shadow.addColorStop(1, '#3d2c2200');
    ink.fillStyle = shadow;
    ink.fillRect(-205, -205, 410, 410);
    ink.restore();

    for (const { x, z, level, delay } of ordered) {
      const lift = smooth(clamp((progress - delay) / .31));
      const elevation = 4 + level * mix(4, 15, lift);
      const left = x - 12, right = x + 12;
      const back = z - 12, front = z + 12;
      const a = project(left, back, elevation);
      const b = project(right, back, elevation);
      const c = project(right, front, elevation);
      const d = project(left, front, elevation);
      const [top, side, end] = surfaces[level];
      face([b, c, project(right, front, 0), project(right, back, 0)], end);
      face([c, d, project(left, front, 0), project(right, front, 0)], side);
      face([a, b, c, d], top);
      ink.beginPath();
      ink.moveTo(...d);
      ink.lineTo(...a);
      ink.lineTo(...b);
      ink.lineWidth = .8;
      ink.strokeStyle = '#fffaed91';
      ink.stroke();
    }

    ink.restore();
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
      draw(2);
      return;
    }
    const elapsed = last === null ? 16 : Math.min(48, now - last);
    last = now;
    progress = mix(progress, target, 1 - Math.exp(-elapsed / 420));
    if (Math.abs(progress - target) < .002) progress = target;
    draw(progress);
    if (progress !== target) schedule();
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
