/** Refinement layer: full-screen explorer, scrolling and toolkit. */
(() => {
'use strict';
const root=document.documentElement,$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const preference=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(pointer:fine)'),clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const menu=$('#siteMenu'),toggle=$('#menuToggle');let previousFocus;
function closeMenu(){if(menu.open)menu.close();}
function openMenu(){previousFocus=document.activeElement;menu.showModal();document.body.classList.add('explorer-open');toggle.setAttribute('aria-expanded','true');$('#menuClose').focus();}
toggle.addEventListener('click',openMenu);$('#menuClose').addEventListener('click',closeMenu);
menu.addEventListener('close',()=>{document.body.classList.remove('explorer-open');toggle.setAttribute('aria-expanded','false');previousFocus?.focus({preventScroll:true});});
$$('.explorer-links a').forEach(link=>link.addEventListener('click',event=>{
 if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
 previousFocus=null;
 closeMenu();
}));
window.addEventListener('portfolio:menu',event=>event.detail.open?openMenu():closeMenu());
// Gentle wheel inertia on desktop; touch and accessibility navigation stay native.
let wheelFrame=0,wheelTarget=scrollY,wheelPosition=scrollY,wheelTime=0;
function stopWheel(){cancelAnimationFrame(wheelFrame);wheelFrame=0;wheelTarget=wheelPosition=scrollY;wheelTime=0;}
function easeWheel(now){if(root.classList.contains('mail-panel-open')){stopWheel();return;}wheelFrame=0;const dt=Math.min(40,wheelTime?now-wheelTime:16);wheelTime=now;wheelPosition+=(wheelTarget-wheelPosition)*(1-Math.exp(-dt/65));if(Math.abs(wheelTarget-wheelPosition)<.5)wheelPosition=wheelTarget;window.scrollTo({top:wheelPosition,behavior:'instant'});if(Math.abs(wheelTarget-wheelPosition)>=.5)wheelFrame=requestAnimationFrame(easeWheel);else wheelTime=0;}
window.addEventListener('wheel',event=>{
 if(root.classList.contains('mail-panel-open')||root.classList.contains('is-booting')||event.defaultPrevented||preference.matches||!fine.matches||menu.open||event.ctrlKey||event.metaKey||Math.abs(event.deltaX)>Math.abs(event.deltaY)||event.target.closest('textarea,input,select,[role="dialog"]'))return;
 const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?innerHeight:1);if(!delta)return;
 if(!wheelFrame){wheelPosition=scrollY;wheelTarget=scrollY;wheelTime=0;}
 wheelTarget=clamp(wheelTarget+delta,0,Math.max(0,root.scrollHeight-innerHeight));event.preventDefault();if(!wheelFrame)wheelFrame=requestAnimationFrame(easeWheel);
},{passive:false});
window.addEventListener('keydown',event=>{if(['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(event.key))stopWheel();});
window.addEventListener('pointerdown',stopWheel,{passive:true});window.addEventListener('touchstart',stopWheel,{passive:true});preference.addEventListener('change',stopWheel);
})();
