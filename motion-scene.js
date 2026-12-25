/* Scroll effects for chapter backgrounds and entrances. */
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const chapters = [...document.querySelectorAll('#hero, .chapter')];
  const active = new Set();
  const arrivals = [
    '.chapter-title', '.chapter .folio', '.intro-copy',
    '.about-print', '.about-story-copy'
  ];
  const entrance = new IntersectionObserver(entries => {
    for (const {isIntersecting, target} of entries) {
      if (!isIntersecting) continue;
      target.classList.add('has-arrived');
      entrance.unobserve(target);
    }
  }, {rootMargin: '0px 0px -5% 0px'});

  const footer = document.querySelector('.site-footer');
  const footerInner = footer?.querySelector('.footer-inner');
  const invitation = document.querySelector('.invite-layout');
  const sectionEntrance = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (entry.intersectionRatio < .42) continue;
      entry.target.classList.add('has-arrived');
      observer.unobserve(entry.target);
    }
  }, {threshold: .42});
  if (footerInner) sectionEntrance.observe(footerInner);
  if (invitation) {
    entrance.observe(invitation);
    entrance.observe(invitation.querySelector('.invite-flight'));
  }

  for (const chapter of chapters) {
    if (chapter.id === 'hire') continue;
    chapter.querySelectorAll(arrivals.join(',')).forEach((element, index) => {
      element.classList.add('motion-arrival');
      element.style.setProperty('--arrival-delay', (index % 4)*65 + 'ms');
      entrance.observe(element);
    });
  }

  let frame = 0;
  let needsMeasure = true;

  function schedule() {
    if(!frame && !document.hidden) frame=requestAnimationFrame(paint);
  }
  function paint() {
    frame=0;
    if (!needsMeasure || document.hidden || document.querySelector('dialog[open]')) return;
    const animate=!reduced.matches;
    for(const chapter of active) {
      const rect=chapter.getBoundingClientRect();
      const pass=animate ? Math.max(0,Math.min(1,(innerHeight-rect.top)/(innerHeight+rect.height))) : .5;
      chapter.style.setProperty('--pass',pass.toFixed(4));
      const entry=animate ? Math.min(1,Math.max(0,(innerHeight-rect.top)/(innerHeight*.64))) : 1;
      chapter.style.setProperty('--entry',entry.toFixed(4));
    }
    needsMeasure=false;
  }
  function measure() { needsMeasure=true; schedule(); }
  const observer=new IntersectionObserver(entries => {
    for(const entry of entries) {
      entry.target.classList.toggle('motion-in-view', entry.isIntersecting);
      if(entry.isIntersecting) active.add(entry.target); else active.delete(entry.target);
    }
    measure();
  });
  chapters.forEach(chapter=>observer.observe(chapter));
  if (footer) observer.observe(footer);
  window.addEventListener('scroll',measure,{passive:true});
  window.addEventListener('resize',measure,{passive:true});
  reduced.addEventListener('change',measure);
  document.addEventListener('visibilitychange',measure);
  document.querySelectorAll('dialog').forEach(dialog=>dialog.addEventListener('close',measure));
})();
