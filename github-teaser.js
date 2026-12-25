/* Decorative world connections, inspired by Aceternity's World Map. */
(() => {
  const section = document.querySelector('#stats');
  const stage = section?.querySelector('.github-teaser-stage');
  if (!stage) return;
  const project = (lat, lng) => [(lng + 180) * 800 / 360, (90 - lat) * 400 / 180];
  const connections = [
    [[64.2008,-149.4937],[34.0522,-118.2437]],
    [[64.2008,-149.4937],[-15.7975,-47.8919]],
    [[-15.7975,-47.8919],[38.7223,-9.1393]],
    [[51.5074,-.1278],[28.6139,77.209]],
    [[28.6139,77.209],[43.1332,131.9113]],
    [[28.6139,77.209],[-1.2921,36.8219]]
  ];
  const routes = connections.map(([start,end],i) => {
    const [x,y] = project(...start), [ex,ey] = project(...end);
    const d = 'M'+x+','+y+' Q'+((x+ex)/2)+','+(Math.min(y,ey)-50)+' '+ex+','+ey;
    return '<path class="world-route" pathLength="1" style="--delay:'+i*.5+'s" d="'+d+'"/>';
  }).join('');
  const nodes = connections.flat().map(point => {
    const [x,y] = project(...point);
    return '<circle class="world-node" cx="'+x+'" cy="'+y+'" r="2"/><circle class="world-pulse" cx="'+x+'" cy="'+y+'" r="2"/>';
  }).join('');
  stage.innerHTML = '<div class="github-world"><svg viewBox="0 0 800 400" aria-hidden="true"><defs><linearGradient id="github-path-gradient"><stop offset="0%" stop-color="#8b623a" stop-opacity="0"/><stop offset="5%" stop-color="#8b623a"/><stop offset="95%" stop-color="#8b623a"/><stop offset="100%" stop-color="#8b623a" stop-opacity="0"/></linearGradient></defs><image href="./assets/images/github-world-map.svg" width="800" height="400" preserveAspectRatio="none"/>'+routes+nodes+'</svg><div class="world-caption"><span>Open source</span><span>Shared with the world ↗</span></div></div>';
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.target === stage) { stage.classList.toggle('world-visible',entry.isIntersecting); if (entry.isIntersecting) stage.classList.add('world-started'); }
      else if (entry.isIntersecting) entry.target.classList.add('is-arriving');
    });
  },{threshold:.15});
  [stage,...section.querySelectorAll('.github-teaser-heading, .github-teaser-beats li, .github-teaser-finale')].forEach(el=>observer.observe(el));
  document.addEventListener('visibilitychange',()=>stage.classList.toggle('world-paused',document.hidden));
})();
