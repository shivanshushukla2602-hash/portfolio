/* Original, wordless illustrations revealed with the matching journal chapter. */
(() => {
  const section = document.querySelector('#journey');
  const stage = section.querySelector('.journey-art');
  const surfaces = [...stage.querySelectorAll('canvas')].map(canvas => ({
    canvas,
    ink: canvas.getContext('2d')
  }));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const tau = Math.PI * 2;
  const palette = [
    ['#78552f', '#c8a574', '#fff1d5'],
    ['#654c35', '#c6a578', '#fff1d5'],
    ['#55453e', '#b39b89', '#f5e9d7'],
    ['#544035', '#b4916d', '#f4dfbb'],
    ['#484639', '#a99c72', '#f2e6c8']
  ];
  let size = 0;
  let pixels = 0;
  let active = 0;
  let frame = 0;
  let started = null;
  let visible = false;

  function ellipse(ink, x, y, rx, ry) {
    ink.beginPath();
    ink.ellipse(x, y, rx, ry, 0, 0, tau);
  }

  function metal(ink, colors, left, top, right, bottom) {
    const fill = ink.createLinearGradient(left, top, right, bottom);
    fill.addColorStop(0, colors[0]);
    fill.addColorStop(.46, colors[1]);
    fill.addColorStop(.65, colors[2]);
    fill.addColorStop(1, colors[0]);
    return fill;
  }

  function code(ink, colors, progress) {
    ink.lineCap = 'round';
    ink.lineJoin = 'round';
    ink.lineWidth = 22;
    ink.strokeStyle = metal(ink, colors, 75, 90, 315, 315);
    const spread = (1 - progress) * 42;
    for (const direction of [-1, 1]) {
      ink.save();
      ink.translate(200 + direction * spread, 198);
      ink.scale(direction, 1);
      ink.beginPath();
      ink.moveTo(71, -83);
      ink.bezierCurveTo(111, -83, 74, -19, 116, 0);
      ink.bezierCurveTo(74, 19, 111, 83, 71, 83);
      ink.stroke();
      ink.restore();
    }
    ink.strokeStyle = colors[2];
    ink.lineWidth = 10;
    ink.beginPath();
    ink.moveTo(187, 228 + (1 - progress) * 20);
    ink.lineTo(214, 164 - (1 - progress) * 20);
    ink.stroke();
  }

  function web(ink, colors, progress) {
    ink.save();
    ink.translate(178, 181);
    ink.rotate(-.19);
    const sphere = ink.createRadialGradient(-37, -42, 8, 4, 0, 105);
    sphere.addColorStop(0, '#9a7952');
    sphere.addColorStop(.76, '#493526');
    sphere.addColorStop(1, '#281e17');
    ellipse(ink, 0, 0, 87, 87);
    ink.fillStyle = sphere;
    ink.fill();
    ink.clip();
    ink.lineWidth = 2;
    ink.strokeStyle = '#f1dbb88c';
    for (const stretch of [36, 65, 86]) {
      ellipse(ink, Math.sin(progress * 2) * 10, 0, stretch, 87);
      ink.stroke();
    }
    for (const y of [-41, 0, 41]) {
      ellipse(ink, 0, y, 86, 18);
      ink.stroke();
    }
    ink.restore();

    ink.save();
    ink.translate(226 + 45 * (1 - progress), 203 + 52 * (1 - progress));
    ink.beginPath();
    ink.moveTo(0, 0);
    ink.lineTo(16, 91);
    ink.lineTo(38, 67);
    ink.lineTo(58, 94);
    ink.lineTo(73, 83);
    ink.lineTo(54, 57);
    ink.lineTo(84, 53);
    ink.closePath();
    ink.lineJoin = 'round';
    ink.lineWidth = 2;
    ink.strokeStyle = '#fff1d5aa';
    ink.fillStyle = metal(ink, colors, 80, 96, 2, 0);
    ink.fill();
    ink.stroke();
    ink.restore();
  }

  function data(ink, colors, progress) {
    const side = metal(ink, colors, 100, 200, 300, 200);
    for (let disk = 2; disk >= 0; disk--) {
      const lift = (1 - progress) * (disk - 1) * 30;
      const y = 132 + disk * 52 + lift;
      ink.beginPath();
      ink.moveTo(99, y);
      ink.lineTo(99, y + 31);
      ink.ellipse(200, y + 31, 101, 31, 0, Math.PI, 0, true);
      ink.lineTo(301, y);
      ink.closePath();
      ink.fillStyle = side;
      ink.fill();
      ellipse(ink, 200, y, 101, 31);
      ink.fillStyle = metal(ink, colors, 230, y + 40, 185, y - 40);
      ink.fill();
      ink.strokeStyle = '#f5e9d78c';
      ink.lineWidth = 1.4;
      ink.stroke();
      ellipse(ink, 268, y + 29, 3, 3);
      ink.fillStyle = '#fff0d4';
      ink.fill();
    }
  }

  function python(ink, colors, progress) {
    for (const direction of [-1, 1]) {
      ink.save();
      ink.translate(200, 198);
      ink.rotate(-.25 * (1 - progress) * direction);
      if (direction === 1) ink.rotate(Math.PI);
      ink.beginPath();
      ink.moveTo(-47, -72);
      ink.bezierCurveTo(-72, -113, 46, -115, 63, -75);
      ink.bezierCurveTo(78, -36, 58, -9, 17, -9);
      ink.lineTo(-21, -9);
      ink.bezierCurveTo(-47, -9, -60, 8, -59, 29);
      ink.bezierCurveTo(-84, 19, -92, -21, -74, -42);
      ink.bezierCurveTo(-63, -54, -42, -52, -20, -52);
      ink.lineTo(17, -52);
      ink.lineTo(17, -62);
      ink.lineTo(-47, -62);
      ink.closePath();
      ink.fillStyle = metal(ink, direction === 1 ? ['#715331', '#dfb77f', '#ffedc9'] : colors, -70, 15, 43, -95);
      ink.fill();
      ellipse(ink, -27, -79, 5, 5);
      ink.fillStyle = '#30241c';
      ink.fill();
      ink.restore();
    }
  }

  function spring(ink, colors, progress) {
    const spread = .48 + progress * .52;
    for (const direction of [-1, 1]) {
      ink.save();
      ink.translate(200, 248);
      ink.scale(direction, 1);
      ink.rotate((1 - spread) * -.52);
      ink.scale(spread, spread);
      ink.beginPath();
      ink.moveTo(0, 0);
      ink.bezierCurveTo(-27, -80, 53, -123, 126, -129);
      ink.bezierCurveTo(131, -61, 92, 10, 0, 0);
      ink.fillStyle = metal(ink, colors, 8, 5, 119, -125);
      ink.fill();
      ink.restore();
    }
    ink.beginPath();
    ink.moveTo(200, 287);
    ink.quadraticCurveTo(188, 252, 203, 225);
    ink.lineCap = 'round';
    ink.lineWidth = 6;
    ink.strokeStyle = colors[1];
    ink.stroke();
  }

  const illustrations = [code, web, data, python, spring];

  function draw(index, progress) {
    const ink = surfaces[index].ink;
    if (!ink || !pixels) return;
    const scale = pixels / 400;
    ink.setTransform(scale, 0, 0, scale, 0, 0);
    ink.clearRect(0, 0, 400, 400);
    const colors = palette[index];
    const glow = ink.createRadialGradient(200, 200, 3, 200, 200, 180);
    glow.addColorStop(0, colors[1] + '31');
    glow.addColorStop(1, colors[0] + '00');
    ink.fillStyle = glow;
    ink.fillRect(0, 0, 400, 400);
    illustrations[index](ink, colors, 1 - (1 - progress) ** 3);
  }

  function tick(now) {
    frame = 0;
    if (!visible || document.hidden || !pixels) return;
    started ??= now;
    const progress = reduced.matches ? 1 : Math.min(1, (now - started) / 1250);
    draw(active, progress);
    if (progress < 1) schedule();
  }

  function schedule() {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(tick);
  }

  new ResizeObserver(([entry]) => {
    const width = entry.contentRect.width;
    const nextPixels = Math.round(width * Math.min(devicePixelRatio || 1, 2));
    if (size === width && pixels === nextPixels) return;
    size = width;
    pixels = nextPixels;
    surfaces.forEach(({ canvas }, index) => {
      canvas.width = pixels;
      canvas.height = pixels;
      draw(index, 1);
    });
    schedule();
  }).observe(stage);

  new MutationObserver(() => {
    active = Number(section.dataset.chapter) || 0;
    started = null;
    schedule();
  }).observe(section, { attributes:true, attributeFilter:['data-chapter'] });

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }).observe(stage);

  active = Number(section.dataset.chapter) || 0;
  reduced.addEventListener('change', schedule);
  document.addEventListener('visibilitychange', schedule);
})();
