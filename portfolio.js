/** Shiv&Shu — content-first, dependency-free motion and interaction. */
(() => {
 'use strict';
 const root=document.documentElement;
 const $=(s,scope=document)=>scope.querySelector(s);
 const $$=(s,scope=document)=>[...scope.querySelectorAll(s)];
 const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v));
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const fine=matchMedia('(hover: hover) and (pointer: fine) and (min-width: 900px)');
 let reduced=motion.matches;
 root.classList.add('js');root.classList.toggle('motion-reduced',reduced);

 // Full-screen explorer is a native modal, coordinated with refinements.js.
 function setMenu(open,returnFocus=false){window.dispatchEvent(new CustomEvent('portfolio:menu',{detail:{open,returnFocus}}));}
 document.addEventListener('click',event=>{
  const anchor=event.target.closest('a[href^="#"]');
  if(event.defaultPrevented||!anchor||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  const target=document.getElementById(anchor.hash.slice(1));if(!target)return;
  setMenu(false);
  const disclosure=target.closest('details');if(disclosure)disclosure.open=true;
  if(!target.hasAttribute('tabindex'))target.tabIndex=-1;target.focus({preventScroll:true});
 });
 if('IntersectionObserver' in window){
  const navSections=$$('main>section[id]');
  const navObserver=new IntersectionObserver(()=>{
   const current=navSections.filter(s=>s.getBoundingClientRect().top<innerHeight*.45).at(-1);
   const id=current?.id || 'hero';
   $$('.explorer-links a').forEach(a=>{if(a.hash==='#'+id)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});
  },{rootMargin:'-10% 0px -45% 0px',threshold:[0,.2,.8]});
  navSections.forEach(s=>navObserver.observe(s));
 }

 // Masked lines and short staggered entrances, with readable static fallbacks.
 // Keep the full name accessible while the first name unfolds letter by letter.
 const firstName = $('.hero-first');
 firstName.replaceChildren(...Array.from(firstName.textContent, (letter, index) => {
  const glyph = document.createElement('span');
  glyph.textContent = letter;
  glyph.style.setProperty('--letter', index);
  return glyph;
 }));
 $$('.text-section,.contact-heading').forEach(heading=>{
  const walker=document.createTreeWalker(heading,NodeFilter.SHOW_TEXT),nodes=[];
  while(walker.nextNode())nodes.push(walker.currentNode);
  let index=0;
  nodes.forEach(node=>{
   const fragment=document.createDocumentFragment();
   node.textContent.split(/(\s+)/).forEach(word=>{
    if(!word.trim()){fragment.append(document.createTextNode(word));return;}
    const mask=document.createElement('span'),inner=document.createElement('span');
    mask.className='title-mask';inner.className='title-word';inner.textContent=word;
    inner.style.setProperty('--word-delay',`${index++*55}ms`);mask.append(inner);fragment.append(mask);
   });node.replaceWith(fragment);
  });
 });
 const reveals=$$('.reveal-fade-up');
 function revealViewport(){reveals.forEach(el=>{const box=el.getBoundingClientRect();if(box.top<innerHeight*.96&&box.bottom>0)el.classList.add('is-visible');});}
 window.addEventListener('portfolio:ready',revealViewport);
 if('IntersectionObserver' in window){
  const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
   if(!entry.isIntersecting||root.classList.contains('is-booting'))return;entry.target.classList.add('is-visible');observer.unobserve(entry.target);
  }),{threshold:.06,rootMargin:'0px 0px -5% 0px'});
  reveals.forEach(el=>observer.observe(el));
 }else reveals.forEach(el=>el.classList.add('is-visible'));

 // Shared depth belongs to real content. Touch, reduced motion, and focused controls stay level.
 const depthSurfaces=$$('.about-photo,.stat-item,.hire-invite,.follow-card,.contact-draft');
 depthSurfaces.forEach(surface=>{
  surface.classList.add('depth-surface');surface.parentElement.classList.add('depth-stage');
  surface.addEventListener('pointermove',event=>{
   if(reduced||!fine.matches||surface.contains(document.activeElement))return;
   const bounds=surface.getBoundingClientRect(),nx=(event.clientX-bounds.left)/bounds.width-.5,ny=(event.clientY-bounds.top)/bounds.height-.5;
   surface.style.setProperty('--surface-x',((nx+.5)*100).toFixed(1)+'%');surface.style.setProperty('--surface-y',((ny+.5)*100).toFixed(1)+'%');
   const angle=Math.min(3,Math.hypot(nx,ny)*5);
   surface.style.setProperty('--surface-rotation',`${(-ny).toFixed(3)} ${nx.toFixed(3)} 0 ${angle.toFixed(2)}deg`);
  },{passive:true});
  surface.addEventListener('pointerleave',()=>surface.style.setProperty('--surface-rotation','0deg'));
 });

 // One demand-driven scheduler for progress, hero field and counters.
 const hero=$('#hero'),canvas=$('#heroField'),ctx=canvas.getContext('2d');
 let raf=0,scrollY=window.scrollY,heroHeight=1,heroWidth=1,travel=1,heroInView=true;
 let pointerX=0,pointerY=0,resizeTimer=0,heroProgress=0,heroMotionTime=0;
 const heroHover = matchMedia('(hover: hover) and (pointer: fine)');
 const ambient = { x: .5, y: .5, targetX: .5, targetY: .5, strength: 0, active: false };
 const activeCounters=new Set();
 const counters=$$('[data-count]').map(node=>({node,target:Number(node.dataset.count),start:0,done:false}));
 function requestFrame(){if(!raf&&!document.hidden)raf=requestAnimationFrame(render);}
 // Contours run behind the headline and meet at the portrait's centre.
 let fieldTime=0, lastField=0, centerY=0, captionY=0;
 function drawField(time){
  const w=heroWidth,h=heroHeight, cx=w/2;
  const t=reduced?0:time*.00042;
  const px=reduced?0:(ambient.x-.5)*ambient.strength;
  const py=reduced?0:(ambient.y-.5)*ambient.strength;
  const cy=centerY-heroProgress*36;
  const span=Math.min(h*.255,w*.31);
  ctx.clearRect(0,0,w,h);
  ctx.save();
  ctx.translate(cx,cy);
  // Two fans of cubic curves change depth as the pointer or page moves.
  const count=w<600?13:21;
  for(const side of [-1,1]){
   ctx.save();
   const amplitude=side<0?Math.min(span,(captionY-centerY)*.79):span;
   ctx.scale(side,side*amplitude/span);
   const wave=Math.sin(t+side*.9);
   const bend=wave*.11+py*side*.52+heroProgress*.38;
   const gradient=ctx.createLinearGradient(0,0,cx,0);
   gradient.addColorStop(0,'#67574500');
   gradient.addColorStop(.38,'#67574566');
   gradient.addColorStop(.72,'#89603c9c');
   gradient.addColorStop(1,'#67574555');
   ctx.strokeStyle=gradient;
   for(let i=0;i<count;i++){
    const f=i/(count-1),v=f-.5;
    ctx.lineWidth=i===0||i===count-1?1.15:.74;
    ctx.beginPath();
    ctx.moveTo(-cx*.05,span*.32);
    ctx.bezierCurveTo(cx*(.36+px*.18),span*(.12+v*.6),
      cx*(.39+v*.32),-span*(1.6+bend+v*.5),
      cx*1.06,-span*(.7+v*.74+wave*.1));
    ctx.stroke();
   }
   ctx.restore();
  }
  ctx.restore();
  // Fade out before the caption at every scroll and pointer position.
  ctx.save();
  const fade=ctx.createLinearGradient(0,captionY-44,0,captionY);
  fade.addColorStop(0,'transparent');
  fade.addColorStop(1,'black');
  ctx.globalCompositeOperation='destination-out';
  ctx.fillStyle=fade;
  ctx.fillRect(0,captionY-44,w,h);
  ctx.restore();
 }
 function drawHoverLight(time, dt) {
  const blocked = reduced || root.classList.contains('is-booting') ||
    root.classList.contains('mail-panel-open') || Boolean($('dialog[open]'));
  if (blocked) {
   ambient.active = false;
   ambient.strength = 0;
   return false;
  }

  const ease = 1 - Math.exp(-dt / 140);
  ambient.x += (ambient.targetX - ambient.x) * ease;
  ambient.y += (ambient.targetY - ambient.y) * ease;
  ambient.strength += ((ambient.active ? 1 : 0) - ambient.strength) * ease;
  if (!ctx || ambient.strength < .012) return ambient.active;

  const x = ambient.x * heroWidth;
  const y = ambient.y * heroHeight;
  const radius = Math.min(heroWidth * .43, 595);
  const phase = time * .001;
  const angle = -.56 + (ambient.x - .5) * .5;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  // Feathered streaks mimic reflected light as it moves across the paper.
  for (let band = 0; band < 3; band++) {
   const offset = (band - 1) * radius * .23 + Math.sin(phase + band * .7) * radius * .045;
   const span = radius * (band === 1 ? .97 : .84);
   const softness = radius * (band === 1 ? .21 : .125);
   ctx.save();
   ctx.translate(0, offset);
   ctx.scale(span, softness);
   const reflection = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
   reflection.addColorStop(0, band === 1 ? '#fffdf7f0' : '#bca07776');
   reflection.addColorStop(.43, band === 1 ? '#fff7e3bc' : '#c8af8e38');
   reflection.addColorStop(1, '#f3e2c300');
   ctx.globalAlpha = ambient.strength;
   ctx.fillStyle = reflection;
   ctx.fillRect(-1, -1, 2, 2);
   ctx.restore();
  }
  ctx.restore();
  return true;
 }
 function render(time){
  raf=0;$('#scrollProgress').style.transform=`scaleX(${clamp(scrollY/travel)})`;
  const runningField=ctx && !reduced && heroInView && !modal.open &&
   !root.matches('.webgl-motion-ready,.is-booting,.mail-panel-open') && !$('dialog[open]');
  let heroMoving=false;
  if(heroInView){
   const heroTarget=reduced?0:clamp(scrollY/(heroHeight*.78));
   const heroDt=Math.min(40,heroMotionTime?time-heroMotionTime:16.67);heroMotionTime=time;
   heroProgress=reduced||Math.abs(heroTarget-heroProgress)<.0004?heroTarget:heroProgress+(heroTarget-heroProgress)*(1-Math.pow(.8,heroDt/16.67));
   heroMoving=Math.abs(heroTarget-heroProgress)>=.0004;
   hero.style.setProperty('--hero-progress',heroProgress.toFixed(4));
   hero.style.setProperty('--hero-x',reduced?'0px':`${pointerX.toFixed(2)}px`);
   hero.style.setProperty('--hero-y',reduced?'0px':`${pointerY.toFixed(2)}px`);
   hero.style.setProperty('--hero-tilt-x',reduced?'0deg':`${(-pointerY).toFixed(2)}deg`);
   hero.style.setProperty('--hero-tilt-y',reduced?'0deg':`${(pointerX * 1.5).toFixed(2)}deg`);
   if (ctx && !root.classList.contains('webgl-motion-ready') && (!runningField || heroMoving || time-lastField>=30)) {
    if(runningField)fieldTime+=Math.min(50,time-lastField);
    lastField=time;
    drawField(fieldTime);
    drawHoverLight(time, heroDt);
   }
  }
  activeCounters.forEach(item=>{
   if(!item.start)item.start=time;
   const p=reduced?1:clamp((time-item.start)/900);
   item.node.textContent=String(Math.round(item.target*(1-Math.pow(1-p,3))));
   if(p===1){item.done=true;activeCounters.delete(item);}
  });
  if(runningField||activeCounters.size||heroMoving)requestFrame();
 }
 if('IntersectionObserver' in window){
  const counterObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{
   if(!entry.isIntersecting)return;
   const item=counters.find(c=>c.node===entry.target);if(item&&!item.done)activeCounters.add(item);
   counterObserver.unobserve(entry.target);requestFrame();
  }),{threshold:.5});counters.forEach(c=>counterObserver.observe(c.node));
  const heroObserver=new IntersectionObserver(entries=>{
   heroInView=entries[0].isIntersecting;heroMotionTime=0;root.classList.toggle('motion-paused',!heroInView||document.hidden||modal.open);requestFrame();
  },{threshold:.01});heroObserver.observe(hero);
 }
 function measure(){
  scrollY=window.scrollY;heroHeight=hero.offsetHeight;heroWidth=hero.clientWidth;travel=Math.max(1,root.scrollHeight-innerHeight);
  const copy=$('.hero-copy',hero);
  centerY=copy.getBoundingClientRect().top-hero.getBoundingClientRect().top+copy.offsetHeight/2;
  captionY=centerY-copy.offsetHeight/2+$('.hero-caption-row',hero).offsetTop;
  if(ctx){const ratio=Math.min(1.5,devicePixelRatio||1);canvas.width=Math.round(heroWidth*ratio);canvas.height=Math.round(heroHeight*ratio);ctx.setTransform(ratio,0,0,ratio,0,0);}
  requestFrame();
 }
 document.addEventListener('close',requestFrame,true);
 window.addEventListener('scroll',()=>{scrollY=window.scrollY;requestFrame();},{passive:true});
 window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(measure,90);},{passive:true});
 hero.addEventListener('pointermove', event => {
  if (reduced || !heroHover.matches || event.pointerType === 'touch') return;
  const bounds = hero.getBoundingClientRect();
  ambient.targetX = clamp((event.clientX - bounds.left) / bounds.width);
  ambient.targetY = clamp((event.clientY - bounds.top) / bounds.height);
  if (!ambient.active && ambient.strength < .012) {
   ambient.x = ambient.targetX;
   ambient.y = ambient.targetY;
  }
  ambient.active = true;
  if (fine.matches) {
   pointerX = (event.clientX / innerWidth - .5) * 6;
   pointerY = (event.clientY / innerHeight - .5) * 5;
  }
  requestFrame();
 }, { passive: true });
 hero.addEventListener('pointerleave', () => {
  ambient.active = false;
  pointerX = pointerY = 0;
  requestFrame();
 });
 heroHover.addEventListener('change', () => {
  if (heroHover.matches) return;
  ambient.active = false;
  pointerX = pointerY = 0;
  requestFrame();
 });
 // Project a ribbon of parallel strands behind the still portrait.
 const portrait = hero.querySelector('.hero-portrait-plane');
 const trails = portrait.querySelector('.portrait-light-trails');
 const trailContext = trails.getContext('2d');
 const hoverInput = matchMedia('(any-hover:hover) and (any-pointer:fine)');
 let trailFrame = 0, trailTime = 0, trailPhase = 0;
 let overPortrait = false, trailOpacity = 0;
 let trailX = 0, trailY = 0, targetX = 0, targetY = 0;

 function ribbonPoint(t, lane, time) {
  const sweep = Math.sin(t*Math.PI);
  const twist = (t-.5)*6 + time*.68 + trailX*.7;
  const depth = Math.cos(twist)*lane*.42;
  const lens = 1 + depth*.18;
  const x = .50 + ((t-.5)*.91 + sweep*trailX*.09)*lens;
  const y = .67 - t*.33 + Math.sin(t*Math.PI*2+time*.57)*.12
    + sweep*trailY*.12 + Math.sin(twist)*lane*.106*lens;
  return [x,y];
 }

 function drawPortraitTrails(now) {
  trailFrame = 0;
  const dt = Math.min(40, trailTime ? now-trailTime : 16);
  trailTime = now;
  trailPhase += dt*.001;
  const response = 1-Math.exp(-dt/125);
  trailOpacity += ((overPortrait ? 1 : 0)-trailOpacity)*response;
  trailX += (targetX-trailX)*response;
  trailY += (targetY-trailY)*response;

  const width = trails.clientWidth, height = trails.clientHeight;
  if (!width || !height) return;
  const ratio = Math.min(1.6, devicePixelRatio || 1);
  const pixelsWide = Math.round(width*ratio), pixelsHigh = Math.round(height*ratio);
  if (trails.width !== pixelsWide || trails.height !== pixelsHigh) {
   trails.width = pixelsWide;
   trails.height = pixelsHigh;
  }
  trailContext.setTransform(ratio,0,0,ratio,0,0);
  trailContext.clearRect(0,0,width,height);
  if (trailOpacity < .012 && !overPortrait) { trailOpacity = trailTime = 0; return; }

  const light = trailContext.createLinearGradient(0,0,width,0);
  light.addColorStop(0,'#bda87900');
  light.addColorStop(.14,'#c9a882a3');
  light.addColorStop(.32,'#f6dfb7');
  light.addColorStop(.63,'#debc84');
  light.addColorStop(.87,'#f1dbb7bc');
  light.addColorStop(1,'#c9a88200');
  trailContext.strokeStyle = light;
  for (let strand=0; strand<19; strand++) {
   const lane = (strand-9)/9;
   trailContext.globalAlpha = trailOpacity*(.28 + .45*(1-Math.abs(lane)));
   trailContext.lineWidth = (strand%6===0 ? 1.2 : .66);
   trailContext.beginPath();
   for(let step=0; step<=46; step++) {
    const [x,y] = ribbonPoint(step/46, lane, trailPhase);
    if(step===0) trailContext.moveTo(x*width,y*height);
    else trailContext.lineTo(x*width,y*height);
   }
   trailContext.stroke();
  }
  trailContext.fillStyle = '#fff2d2';
  for (let n=0; n<6; n++) {
   const t = (trailPhase*.14 + n*.173)%1;
   const [x,y] = ribbonPoint(t,(n%3-1)*.65,trailPhase);
   trailContext.globalAlpha = trailOpacity*Math.sin(t*Math.PI)**2;
   trailContext.beginPath();
   trailContext.arc(x*width,y*height,n%2===0 ? 1.65 : 1.1,0,Math.PI*2);
   trailContext.fill();
  }
  trailFrame = requestAnimationFrame(drawPortraitTrails);
 }

 function resetPortraitTrails() {
  cancelAnimationFrame(trailFrame);
  overPortrait = false;
  trailOpacity = trailFrame = trailTime = 0;
  trailContext?.clearRect(0,0,trails.width,trails.height);
 }

 portrait.addEventListener('pointermove', event => {
  if (!trailContext || reduced || !hoverInput.matches || event.pointerType==='touch') return;
  const box = portrait.getBoundingClientRect();
  targetX = clamp((event.clientX-box.left)/box.width)-.5;
  targetY = clamp((event.clientY-box.top)/box.height)-.5;
  overPortrait = true;
  if (!trailFrame) trailFrame = requestAnimationFrame(drawPortraitTrails);
 }, {passive:true});
 portrait.addEventListener('pointerleave', () => { overPortrait = false; });
 motion.addEventListener('change', resetPortraitTrails);
 hoverInput.addEventListener('change', resetPortraitTrails);
 document.addEventListener('visibilitychange', () => { if(document.hidden) resetPortraitTrails(); });

 document.addEventListener('visibilitychange',()=>{
  root.classList.toggle('motion-paused',document.hidden||!heroInView||modal.open);
  if(document.hidden){ambient.active=false;ambient.strength=0;cancelAnimationFrame(raf);raf=0;activeCounters.forEach(c=>{c.node.textContent=String(c.target);c.done=true;});activeCounters.clear();}else requestFrame();
 });

 // The existing light-theme SevaRecover build, inside a native dialog.
 const modal=$('#projectModal'),frame=$('#previewFrame');let modalTrigger=null,modalOverflow='';
 const boundFrames=new WeakSet();
 function closePreview(){
  if(!modal.open)return;modal.close();frame.src='about:blank';root.style.overflow=modalOverflow;
  root.classList.toggle('motion-paused',document.hidden||!heroInView);
  if(modalTrigger?.isConnected)modalTrigger.focus({preventScroll:true});requestFrame();
 }
 $$('[data-preview]').forEach(link=>link.addEventListener('click',event=>{
  if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||typeof modal.showModal!=='function')return;
  event.preventDefault();setMenu(false);modalTrigger=link;$('#previewTitle').textContent=link.dataset.previewTitle;
  frame.title=link.dataset.previewTitle+' interactive preview';$('#previewExternal').href=link.dataset.preview;
  $$('.preview-devices button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===0)));frame.style.width='100%';
  modalOverflow=root.style.overflow;root.style.overflow='hidden';modal.showModal();root.classList.add('motion-paused');frame.src=link.dataset.preview;$('#closePreview').focus();
 }));
 $('#closePreview').addEventListener('click',closePreview);
 modal.addEventListener('cancel',event=>{event.preventDefault();closePreview();});
 modal.addEventListener('click',event=>{if(event.target!==modal)return;const r=modal.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)closePreview();});
 $$('.preview-devices button').forEach(button=>button.addEventListener('click',()=>{
  $$('.preview-devices button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));frame.style.width=button.dataset.width;
 }));
 function bindFrameEscape(){
  if(!modal.open)return;
  try{const doc=frame.contentDocument;if(!doc||boundFrames.has(doc))return;boundFrames.add(doc);doc.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();closePreview();}});}catch{/* Cross-origin frames use the visible close control. */}
 }
 frame.addEventListener('load',bindFrameEscape);
 frame.addEventListener('focus',bindFrameEscape);
 window.addEventListener('blur',bindFrameEscape);

 function applyMotion(){
  reduced=motion.matches;root.classList.toggle('motion-reduced',reduced);
  window.dispatchEvent(new CustomEvent('portfolio:motion-change',{detail:{reduced}}));
  if(reduced){reveals.forEach(el=>el.classList.add('is-visible'));counters.forEach(c=>{c.node.textContent=String(c.target);c.done=true;});activeCounters.clear();pointerX=pointerY=0;}
  requestFrame();
 }
 motion.addEventListener('change',applyMotion);
 // Loading tracks the critical image and fonts, with a short presentation and a hard escape hatch.
 function startPortfolioIntro(){
  const loader=$('#portfolioLoader');
  if(performance.getEntriesByType('navigation')[0]?.type === 'reload') window.scrollTo({top:0,left:0,behavior:'instant'});
  if(reduced || (location.hash && location.hash !== '#hero') || window.scrollY > 0) return;
  root.classList.add('is-booting');
  loader.hidden=false;
  const began=performance.now();let done=false;
  loader.setAttribute('aria-hidden','false');
  const blocked=$$('.site-nav,main,.site-footer,.skip-link');
  blocked.forEach(el=>{if(!el.inert){el.inert=true;el.setAttribute('data-boot-inert','');}});
  const title=$('.loader-title',loader);
  const surnameStart=title.textContent.lastIndexOf(' ')+1;
  title.replaceChildren(...Array.from(title.textContent,(letter,index)=>{
   const glyph=document.createElement('span');
   glyph.textContent=letter;
   if(index>=surnameStart)glyph.className='loader-surname';
   glyph.style.setProperty('--order',index);
   return glyph;
  }));
  const wave=$('.loader-wave',loader);
  for(let i=0;i<65;i++){
   const bar=document.createElement('i');
   const envelope=Math.exp(-(((i-32)/10)**2));
   bar.style.setProperty('--height', (10+envelope*90)+'%');
   bar.style.setProperty('--offset', (-i*32)+'ms');
   wave.append(bar);
  }
  function dock(){
   if(done)return;
   const mark=$('.loader-symbol',loader).getBoundingClientRect();
   const brand=$('.site-nav .brand-mark').getBoundingClientRect();
   const x=brand.left+brand.width/2, y=brand.top+brand.height/2;
   const radius=brand.width/2;
   loader.style.setProperty('--dock-radius',brand.width*17/64+'px');
   const insets=[y-radius,innerWidth-x-radius,innerHeight-y-radius,x-radius];
   loader.style.setProperty('--dock-inset',insets.map(n=>n+'px').join(' '));
   // The mark returns to the centre before the whole screen docks.
   loader.style.setProperty('--dock-x',(x-loader.clientWidth/2)+'px');
   loader.style.setProperty('--dock-y',(y-mark.top-mark.height/2)+'px');
   loader.style.setProperty('--dock-scale',brand.width*36/64/mark.width);
   loader.classList.add('is-leaving');
   setTimeout(()=>{
    if(done)return;
    root.classList.add('is-intro-revealing');
    revealViewport();
   },600);
   loader.addEventListener('animationend',event=>{
    if(event.target===loader && event.animationName==='intro-dock')release();
   });
  }
  function release(){
   if(done)return;done=true;clearTimeout(deadline);
   root.classList.remove('is-booting','is-intro-revealing');loader.hidden=true;loader.setAttribute('aria-hidden','true');
   blocked.forEach(el=>{if(el.hasAttribute('data-boot-inert')){el.inert=false;el.removeAttribute('data-boot-inert');}});
   if(loader.contains(document.activeElement))$('.site-nav .brand-wordmark').focus({preventScroll:true});
   window.dispatchEvent(new Event('portfolio:ready'));measure();
  }
  const deadline=setTimeout(release,3500);
  $('#skipLoader').addEventListener('click',release,{once:true});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!done)release();});
  motion.addEventListener('change',event=>{if(event.matches)release();});
  window.addEventListener('pagehide',release,{once:true});
  const heroImage=$('.hero-portrait');
  const critical=[document.fonts?document.fonts.ready:Promise.resolve(),heroImage?.decode?heroImage.decode():Promise.resolve()];
  Promise.allSettled(critical).then(()=>{
   if(!done)setTimeout(dock,Math.max(0,1530-(performance.now()-began)));
  });

 }
 $('#currentYear').textContent=String(new Date().getFullYear());
 root.classList.add('motion-ready');applyMotion();measure();startPortfolioIntro();
 if(document.fonts)document.fonts.ready.then(measure);window.addEventListener('load',measure,{once:true});
})();
