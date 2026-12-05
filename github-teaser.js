/* An illustrative Git graph advances through two merges as the stats scroll by. */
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
  const highlight = '#ddc7a6';
  const cream = '#f7eee0';
  const branches = [
    { start: 105, end: 242, lane: 103, label: 'feature' },
    { start: 205, end: 348, lane: 235, label: 'fix' }
  ];
  const commits = [
    [56, 169], [105, 169], [154, 103], [195, 103], [205, 169],
    [242, 169], [259, 235], [302, 235], [348, 169], [380, 169]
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

  function traceBranch({ start, end, lane }) {
    ink.beginPath();
    ink.moveTo(start, 169);
    ink.bezierCurveTo(start + 29, 169, start + 17, lane, start + 48, lane);
    ink.lineTo(end - 48, lane);
    ink.bezierCurveTo(end - 17, lane, end - 29, 169, end, 169);
    ink.stroke();
  }

  function draw(value) {
    ink.setTransform(ratio, 0, 0, ratio, 0, 0);
    ink.clearRect(0, 0, width, height);
    const scale = Math.min((width - 24) / 418, (height - 20) / 300);
    if (scale <= 0) return;
    ink.save();
    ink.translate((width - 418 * scale) / 2, (height - 300 * scale) / 2);
    ink.scale(scale, scale);

    ink.fillStyle = cream;
    ink.font = '600 18px monospace';
    ink.fillText('Branching and merging', 36, 47);
    ink.fillStyle = '#bdbdbb';
    ink.font = '14px monospace';
    ink.fillText('main', 36, 151);
    for (const { start, lane, label } of branches) {
      ink.fillText(label, start + 44, lane + (lane < 169 ? -18 : 28));
    }

    ink.lineWidth = 2;
    ink.lineCap = 'round';
    ink.strokeStyle = '#96969688';
    ink.beginPath();
    ink.moveTo(36, 169);
    ink.lineTo(382, 169);
    ink.stroke();
    branches.forEach(traceBranch);

    // Keep the full diagram visible as a highlight advances through both merges.
    const edge = mix(118, 392, value / 2);
    ink.save();
    ink.beginPath();
    ink.rect(0, 68, edge, 198);
    ink.clip();
    ink.strokeStyle = highlight;
    ink.lineWidth = 2.5;
    ink.beginPath();
    ink.moveTo(36, 169);
    ink.lineTo(382, 169);
    ink.stroke();
    branches.forEach(traceBranch);
    ink.restore();

    for (const [x, y] of commits) {
      ink.beginPath();
      ink.arc(x, y, 4.8, 0, Math.PI * 2);
      ink.fillStyle = x <= edge ? cream : '#1d1d1d';
      ink.strokeStyle = x <= edge ? highlight : '#a1a1a1';
      ink.lineWidth = 1.7;
      ink.fill();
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
