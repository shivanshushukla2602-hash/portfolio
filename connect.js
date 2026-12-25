(() => {
  const triggers = document.querySelectorAll('#emailCard, [data-open-mail]');
  const panel = document.querySelector('#mailPanel');
  const form = document.querySelector('#mailPanelForm');
  const status = document.querySelector('#mailPanelStatus');
  const send = document.querySelector('#mailPanelSend');
  const root = document.documentElement;
  let scrollPosition = 0;
  let returnFocus;
  let pending = false;
  let challenge, authorization, expiryTimer;
  let resendTimer;

  if (typeof panel.showModal !== 'function') return;
  const flight = panel.querySelector('.mail-flight');
  const heading = panel.querySelector('#mail-panel-title');
  const receipt = flight.querySelector('.mail-flight-status');
  const done = flight.querySelector('.mail-done');
  const note = flight.querySelector('.mail-note');
  const plane = flight.querySelector('.mail-aircraft');
  const canvas = flight.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const atlas = new Image();
  const radius = 210;
  const destination = 77.59;
  const radians = Math.PI / 180;
  let frame, started, texture, sphere, offsets;
  let longitude = destination;
  let drag;

  // Cache the orthographic projection. Rotation only shifts the texture longitude.
  function prepareEarth() {
    const map = document.createElement('canvas');
    map.width = atlas.naturalWidth;
    map.height = atlas.naturalHeight;
    const brush = map.getContext('2d');
    brush.drawImage(atlas, 0, 0);
    texture = brush.getImageData(0, 0, map.width, map.height).data;
    const size = radius * 2;
    sphere = ctx.createImageData(size, size);
    offsets = new Int32Array(size * size * 3);
    for (let i = 0; i < size * size; i++) {
      const x = (i % size - radius) / radius;
      const y = (Math.floor(i / size) - radius) / radius;
      const z = Math.sqrt(1 - x*x - y*y);
      if (!Number.isFinite(z)) continue;
      offsets[i*3] = Math.floor((.5 + Math.atan2(x,z)/(2*Math.PI)) * map.width);
      offsets[i*3+1] = Math.floor((.5 + Math.asin(y)/Math.PI) * map.height) * map.width;
      offsets[i*3+2] = Math.round(100 * (.45 + .6*z - .27*x - .28*y));
      sphere.data[i*4+3] = 255;
    }
  }

  function drawEarth() {
    if (!ctx) return;
    ctx.clearRect(0,0,640,640);
    if (!texture) {
      ctx.fillStyle = '#39332b';
      ctx.beginPath();
      ctx.arc(320,320,radius,0,2*Math.PI);
      ctx.fill();
      return;
    }
    const shift = Math.round(((longitude % 360 + 360) % 360) * atlas.naturalWidth / 360);
    const pixels = sphere.data;
    for (let i=0, j=0; i<pixels.length; i+=4, j+=3) {
      if (!pixels[i+3]) continue;
      const src = 4 * (offsets[j+1] + (offsets[j]+shift) % atlas.naturalWidth);
      const light = offsets[j+2] / 100;
      pixels[i] = texture[src] * light;
      pixels[i+1] = texture[src+1] * light;
      pixels[i+2] = texture[src+2] * light;
    }
    ctx.putImageData(sphere,320-radius,320-radius);
  }

  function drawPin(scale) {
    if (!ctx) return;
    const lat = 12.97*radians;
    const angle = (destination-longitude)*radians;
    if (Math.cos(angle)<0) return;
    ctx.save();
    ctx.translate(320+radius*Math.cos(lat)*Math.sin(angle),320-radius*Math.sin(lat));
    ctx.scale(scale,scale);
    ctx.fillStyle = '#fff4dc';
    ctx.strokeStyle = '#493726';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0,0);
    ctx.bezierCurveTo(-6,-11,-21,-24,-21,-36);
    ctx.arc(0,-36,21,Math.PI,2*Math.PI);
    ctx.bezierCurveTo(21,-24,6,-11,0,0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#493726';
    ctx.beginPath();
    ctx.arc(0,-36,8,0,2*Math.PI);
    ctx.fill();
    ctx.restore();
  }

  const faces = [...plane.querySelectorAll('polygon')];
  const ink = plane.querySelector('.mail-ink');
  const foldTime = 2030;
  const orbitTime = 2350;
  const landingTime = foldTime + orbitTime;
  function ease(value) {
    const t = Math.max(0, Math.min(1,value));
    return t*t*(3-2*t);
  }

  // The sheet and aircraft share the same vertices, including the centre pleat.
  function foldPaper(elapsed) {
    const ms = Math.max(0,elapsed-250);
    const corner = ease((ms-260)/420);
    const tuck = ease((ms-680)/420);
    const wings = ease((ms-1040)/480);
    const launch = ease((ms-1420)/360);
    const mix = (a,b,t) => a+(b-a)*t;
    const tip = [440,178-127*wings];
    const shade = (light,dark,t) => 'rgb('+light.map((v,i)=>Math.round(mix(v,dark[i],t))).join(' ')+')';
    const paper = [255,250,240];
    function face(index, points, color, crease) {
      const el = faces[index];
      el.setAttribute('points',points.join(' '));
      el.setAttribute('fill',color);
      el.setAttribute('stroke',crease || color);
    }
    // Rotate both right corners around their diagonal creases. The reverse
    // faces darken as they turn edge-on, catching light as they lie flat.
    for (const sign of [-1,1]) {
      const top = sign<0;
      const i = top ? 0 : 1;
      const y = 178+127*sign;
      const tail = top ? [75,mix(y,165,wings)] : [mix(75,377,wings),mix(y,306,wings)];
      const crease = [mix(313,75,tuck),y];
      const root = top ? [mix(75,211,wings),mix(178,208,wings)] :
        [mix(75,246,wings),mix(178,226,wings)];
      const theta = Math.PI*corner;
      const turn = (1-Math.cos(theta))/2;
      const lift = 35*Math.sin(theta);
      const flap = [440-127*turn-lift, y-sign*127*turn-lift];
      const tone = top ? [246,231,199] : [145,115,79];
      face(i,[tail,wings ? tail : crease,tip,root],shade(paper,tone,wings),'#c6ad86');
      faces[i].setAttribute('stroke-opacity',String(wings));
      face(i+2,[crease,[mix(flap[0],75,tuck),mix(flap[1],y,tuck)],tip],
        shade(paper,[163,133,94],.72*Math.sin(theta)+.26*corner));
      faces[i+2].style.opacity = 1-tuck;
    }
    const left = [75+136*wings,178+30*wings];
    const spine = [75+143*wings,178+127*wings];
    const right = [75+171*wings,178+48*wings];
    face(4,[left,tip,spine],'url(#wing-fold)','#362c20');
    face(5,[spine,right,tip],'#29231c','#29231c');
    face(6,[spine,right,[75+229*wings,178+82*wings]],'#786044');
    for (const el of faces.slice(4)) el.style.opacity = Math.min(1,wings*8);
    ink.style.opacity = 1-ease((ms-190)/280);
    const settle = 1-ease(elapsed/320);
    const scale = 1+.28*settle-.13*tuck-.23*wings-.34*launch;
    plane.style.opacity = 1;
    plane.style.transform = 'translateY('+settle*6+'%) rotate('+(-9*tuck+24*launch)+'deg) scale('+scale+')';
    canvas.style.opacity = ease((ms-900)/760);
    canvas.style.transform = 'scale('+(.78+.22*ease((ms-900)/760))+')';
  }

  function orbit(t) {
    const angle = t*2*Math.PI;
    const x = 278*Math.sin(angle);
    const y = -.34*x + 88*(Math.cos(angle)-1) - 47*t;
    return { x, y, depth:Math.cos(angle), behind:Math.cos(angle)<0 && x*x+y*y<radius*radius };
  }

  function drawPlane(t, size) {
    const point = orbit(t);
    const next = orbit(t+.001);
    const angle = Math.atan2(next.y-point.y,next.x-point.x) + .61;
    // Hide the portion of the luminous trail passing behind the earth.
    ctx.save();
    ctx.translate(320,320);
    ctx.lineCap = 'round';
    ctx.shadowColor = '#ffbf5d';
    ctx.shadowBlur = 10;
    ctx.strokeStyle = '#ffe4a8';
    for (let i=1; i<=64; i++) {
      const u = t-(64-i)*.004;
      if (u<.004) continue;
      const a = orbit(u-.004), b = orbit(u);
      if (a.behind || b.behind) continue;
      ctx.globalAlpha = i/64;
      ctx.lineWidth = 1+i/18;
      ctx.beginPath();
      ctx.moveTo(a.x,a.y);
      ctx.lineTo(b.x,b.y);
      ctx.stroke();
    }
    ctx.restore();
    plane.style.opacity = point.behind ? 0 : size;
    plane.style.transform = 'translate('+point.x/6.4+'cqw,'+point.y/6.4+'cqw) rotate('+angle+'rad) scale('+size*(.233+.067*point.depth)+')';
  }

  function arrive() {
    canvas.style.opacity = 1;
    canvas.style.transform = 'none';
    flight.classList.remove('departing');
    flight.classList.add('arrived');
    plane.style.opacity = 0;
    longitude = destination;
    drawEarth();
    drawPin(1);
    receipt.textContent = 'Message sent.';
    done.hidden = false;
    note.textContent = '';
  }

  function animate(now) {
    if (flight.hidden) return;
    if (reduced.matches) {
      arrive();
      return;
    }
    const elapsed = now - started;
    if (elapsed<foldTime) {
      foldPaper(elapsed);
      frame = requestAnimationFrame(animate);
      return;
    }
    if (!flight.classList.contains('departing')) {
      foldPaper(foldTime);
      flight.classList.add('departing');
    }
    const t = Math.min(1,(elapsed-foldTime)/orbitTime);
    longitude = destination - 240*(1-t);
    drawEarth();
    if (t<1) drawPlane(t,Math.min(1,(1-t)*10));
    else plane.style.opacity = 0;
    if (t===1) drawPin(Math.min(1,(elapsed-landingTime)/260));
    if (elapsed >= landingTime+260) {
      arrive();
      return;
    }
    frame = requestAnimationFrame(animate);
  }

  function resetFlight() {
    cancelAnimationFrame(frame);
    flight.hidden = true;
    heading.textContent = 'New message';
    send.hidden = false;
    flight.classList.remove('departing','arrived');
    note.textContent = '';
    plane.style.opacity = 0;
    done.hidden = true;
    drag = undefined;
  }

  atlas.onload = () => {
    if (!ctx) return;
    prepareEarth();
    if (!flight.hidden) {
      drawEarth();
      if (!done.hidden) drawPin(1);
    }
  };
  done.addEventListener('click', () => panel.close());
  canvas.addEventListener('pointerdown', event => {
    if (done.hidden) return;
    canvas.setPointerCapture(event.pointerId);
    drag = { start:event.clientX, longitude };
  });
  canvas.addEventListener('pointermove', event => {
    if (!drag) return;
    longitude = drag.longitude - (event.clientX-drag.start)*180/canvas.clientWidth;
    drawEarth();
    drawPin(1);
  });
  canvas.addEventListener('lostpointercapture', () => { drag = undefined; });

  const verification = form.querySelector('.mail-verification');
  const code = form.querySelector('#mailCode');
  const help = form.querySelector('#mailCodeHelp');
  const resend = form.querySelector('#mailResend');
  const hint = form.querySelector('.mail-verify-hint');
  const verified = form.querySelector('.mail-verified');
  const mark = panel.querySelector('.mail-mark');
  let takeoff;

  function landInComposer() {
    takeoff?.remove();
    takeoff = null;
    mark.parentElement.classList.remove('incoming');
  }

  function flyToComposer(source) {
    if (!source || reduced.matches || !HTMLElement.prototype.showPopover || !mark.animate) return;
    const target = mark.getBoundingClientRect();
    const drawer = panel.getBoundingClientRect();
    // Compensate for the drawer's current slide-in transform.
    const dx = innerWidth - drawer.right + target.left + target.width/2 - source.left - source.width/2;
    const dy = target.top + target.height/2 - source.top - source.height/2;
    const scale = target.width/source.width;
    const lift = Math.min(95,source.top*.35);
    const flyer = document.createElement('div');
    flyer.className = 'mail-takeoff';
    flyer.popover = 'manual';
    flyer.setAttribute('aria-hidden','true');
    flyer.append(mark.cloneNode(true));
    Object.assign(flyer.style, {
      width:source.width+'px', left:source.left+'px',
      top:source.top+source.height/2-source.width*289/790+'px'
    });
    panel.append(flyer);
    flyer.showPopover();
    takeoff = flyer;
    root.classList.add('plane-in-composer');
    mark.parentElement.classList.add('incoming');
    const motion = flyer.animate([
      { transform:'translate(0,0) rotate(0deg) scale(1)' },
      { transform:'translate('+dx*.24+'px,'+(dy*.32-lift)+'px) rotate(-16deg) scale(.6)', offset:.32 },
      { transform:'translate('+dx*.84+'px,'+(dy*.82-lift*.4)+'px) rotate(12deg) scale('+scale*1.6+')', offset:.79 },
      { transform:'translate('+dx+'px,'+dy+'px) rotate(0deg) scale('+scale+')' }
    ], { duration:940, easing:'cubic-bezier(.38,0,.2,1)', fill:'forwards' });
    motion.onfinish = () => { if (takeoff===flyer) landInComposer(); };
  }

  function clearCode() {
    clearTimeout(resendTimer);
    resendTimer = null;
    clearTimeout(expiryTimer);
    challenge = authorization = null;
    verified.hidden = true;
    code.value = '';
    verification.hidden = code.disabled = true;
    code.required = false;
    hint.hidden = false;
    send.textContent = 'Verify email';
  }

  function lockForm(locked) {
    pending = send.disabled = locked;
    for (const field of form.querySelectorAll('input, textarea')) field.readOnly = locked;
    resend.disabled = locked || Boolean(resendTimer);
    if (!locked) send.textContent = authorization ? 'Send' : challenge ? 'Check code' : 'Verify email';
  }

  async function request(action,data) {
    const response = await fetch(form.action, {
      method:'POST', headers:{'Content-Type':'application/json',Accept:'application/json'},
      body:JSON.stringify({ ...data, action, challenge:action==='verify' ? challenge : undefined,
        code:action==='verify' ? code.value.trim() : undefined,
        authorization:action==='send' ? authorization : undefined }),
      signal:AbortSignal.timeout(20000)
    });
    const result = await response.json().catch(()=>null);
    if ([410,409].includes(response.status) || (action==='send' && response.status===403)) clearCode();
    const valid = action==='request' ? result?.challenge?.proof :
      action==='verify' ? result?.authorization?.proof : result?.ok===true;
    if (!response.ok || !valid) {
      throw new Error(result?.error || 'Email verification is unavailable. Your draft is still here.');
    }
    return result;
  }

  async function requestCode(data) {
    lockForm(true);
    status.textContent = 'Requesting a verification code…';
    send.textContent = 'Requesting…';
    try {
      const result = await request('request',data);
      challenge = result.challenge;
      clearTimeout(expiryTimer);
      expiryTimer = setTimeout(()=>{
        if (pending) return;
        clearCode();
        status.textContent = 'Verification expired. Request another code to continue.';
      },600000);
      hint.hidden = true;
      verification.hidden = code.disabled = false;
      code.required = true;
      code.value = '';
      help.textContent = 'Enter the code sent to '+data.email+'. It expires in 10 minutes.';
      status.textContent = '';
      clearTimeout(resendTimer);
      resend.textContent = 'Resend in 1 min';
      resendTimer = setTimeout(()=>{
        resendTimer = null;
        resend.textContent = 'Resend code';
        resend.disabled = pending;
      },60000);
    } catch (error) {
      status.textContent = error.message;
    } finally {
      lockForm(false);
      panel.scrollTop = 0;
      if (challenge && panel.open) code.focus({preventScroll:true});
    }
  }

  form.addEventListener('input', event=>{
    if (event.target === code || pending) return;
    if (challenge || authorization) clearCode();
    status.textContent = '';
  });
  resend.addEventListener('click',()=>{
    if (!pending && challenge) requestCode(Object.fromEntries(new FormData(form)));
  });
  for (const trigger of triggers) {
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (panel.open) return;

      const source = trigger.id==='contactForm' ? document.querySelector('#paper-plane-art').getBoundingClientRect() : null;
      returnFocus = trigger;
      scrollPosition = window.scrollY;
      root.style.setProperty('--mail-page-offset', -scrollPosition + 'px');
      root.classList.add('mail-panel-open');
      if (!pending && !challenge && !authorization) status.textContent = '';
      if (!atlas.src) atlas.src = './assets/images/mail-atlas.svg';
      panel.showModal();
      panel.scrollTop = 0;
      if (source?.width && source.bottom>0 && source.top<innerHeight) flyToComposer(source);
    });
  }

  panel.addEventListener('close', () => {
    resetFlight();
    landInComposer();
    root.classList.remove('mail-panel-open','plane-in-composer');
    root.style.removeProperty('--mail-page-offset');
    window.scrollTo({ top:scrollPosition, behavior:'instant' });
    returnFocus?.focus({ preventScroll:true });
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (pending || !flight.hidden) return;
    const data = Object.fromEntries(new FormData(form));
    if (!data.message.trim()) {
      status.textContent = 'Write a message before sending.';
      form.elements.message.focus();
      return;
    }

    if (data.website) {
      status.textContent = 'The message could not be submitted.';
      return;
    }
    if (!challenge && !authorization) return requestCode(data);
    lockForm(true);
    status.textContent = authorization ? 'Sending your message…' : 'Checking your code…';
    send.textContent = authorization ? 'Sending…' : 'Checking…';
    try {
      if (!authorization) {
        const result = await request('verify',data);
        authorization = result.authorization;
        challenge = null;
        code.value = '';
        verification.hidden = code.disabled = true;
        code.required = false;
        verified.hidden = false;
        status.textContent = '';
        lockForm(false);
        if (panel.open) send.focus({preventScroll:true});
        return;
      }
      await request('send',data);
    } catch (error) {
      status.textContent = error.message;
      lockForm(false);
      panel.scrollTop = 0;
      if (challenge) code.select();
      return;
    }
    form.reset();
    clearCode();
    lockForm(false);
    status.textContent = 'Message sent.';
    if (!panel.open) return;
    send.hidden = true;
    note.textContent = data.message.trim().slice(0,160);
    receipt.textContent = 'Message sent.';
    flight.hidden = false;
    heading.textContent = 'To Shivanshu';
    panel.querySelector('.mail-panel-close').focus({preventScroll:true});
    panel.scrollTop = 0;
    longitude = destination-240;
    drawEarth();
    started = performance.now();
    if (!reduced.matches && ctx) {
      foldPaper(0);
      frame = requestAnimationFrame(animate);
    } else {
      arrive();
    }
  });
})();
