/* One set of materials, with a different assembly sequence for each topic. */
(() => {
  const scene = document.querySelector('.journey-scene');
  const art = scene.querySelector('.journey-art');
  const repeat = (n, render) => Array.from({length:n}, (_,i) => render(i)).join('');
  const paint = name => `url(#study-${name})`;
  const gradient = (name, colors, horizontal=false) => `
    <linearGradient id="study-${name}" x2="${horizontal?1:.72}" y2="${horizontal?0:1}">
      ${colors.map((color,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${color}"/>`).join('')}
    </linearGradient>`;
  const defs = `<defs>
    ${gradient('graphite',['#70685d','#39352f','var(--portfolio-ink)','#37322c'])}
    ${gradient('sand',['#fffaeb','#dcc49f','#9a7855','var(--portfolio-accent)'])}
    ${gradient('steel',['#211e19','#565047','#39352e','#191714','#302b25'],true)}
    ${gradient('brass',['#83694e','#f0dbb9','#c4a47b','#826547','#a88c68'],true)}
    <radialGradient id="study-stone" cx=".3" cy=".2" r=".83">
      <stop stop-color="#746b5f"/><stop offset=".5" stop-color="#38342e"/><stop offset="1" stop-color="var(--portfolio-ink)"/>
    </radialGradient>
    <radialGradient id="study-shadow"><stop stop-color="#35271b" stop-opacity=".23"/><stop offset="1" stop-color="#35271b" stop-opacity="0"/></radialGradient>
    <clipPath id="study-sphere"><circle cx="207" cy="166" r="119"/></clipPath>
  </defs>`;
  const part = (body,delay=0,x=0,y=14,turn=0) =>
    `<g class="study-part" style="--delay:${delay}ms;--x:${x}px;--y:${y}px;--turn:${turn}deg">${body}</g>`;
  const shadow = (y,rx) => `<ellipse cx="220" cy="${y}" rx="${rx}" ry="14" fill="${paint('shadow')}"/>`;
  const trace = d => `<path class="study-trace" d="${d}" pathLength="1" fill="none" stroke="#b28d5d" stroke-width="5"/>`;

  // Grow a search tree one level at a time, then follow a single branch.
  const point = (level,i) => [220+(i+.5-2**level/2)*384/2**level,55+level*74];
  const branch = (level,i) => {
    const [x,y] = point(level-1,Math.floor(i/2));
    const [u,v] = point(level,i);
    return `M${x} ${y}C${x} ${y+43} ${u} ${v-43} ${u} ${v}`;
  };
  const route = [0,1,2,5];
  const tree = repeat(3,k=>part(`<path d="${repeat(2**(k+1),i=>branch(k+1,i))}" stroke="var(--portfolio-accent)" stroke-width="2.6" fill="none"/>`,k*125,0,-10))
    + trace(route.slice(1).map((i,k)=>branch(k+1,i)).join(' '))
    + repeat(4,k=>repeat(2**k,i=>{
      const [x,y]=point(k,i), r=24-k*3.4, on=route[k]===i;
      return `<g transform="translate(${x} ${y})">${part(`
        <circle cy="3" r="${r}" fill="${on?'#715638':'#141310'}"/>
        <circle r="${r}" fill="${paint(on?'sand':'stone')}" stroke="${on?'#ad916d':'#3f3931'}"/>
        <circle r="${r*.38}" fill="${on?'#4c3928':'#eee2cd'}"/>
        ${k===3 && on?'<circle class="study-target" r="21" fill="none" stroke="#9d7e58" stroke-width="1.6"/>':''}
      `,k*125+i*18,0,-9)}</g>`;
    }));

  const web = shadow(314,132)+part(`
    <g transform="rotate(-20 207 166)">
      <circle cx="207" cy="166" r="119" fill="${paint('stone')}"/>
      <g clip-path="url(#study-sphere)" stroke="#f0dec0" stroke-width="1.45" opacity=".77" fill="none">
        ${repeat(3,i=>`<ellipse cx="207" cy="166" rx="${[38,76,104][i]}" ry="119"/>`)}
        ${repeat(7,i=>`<path d="M75 ${58+i*34}q132 46 264 0"/>`)}
      </g>
    </g>`,0,0,0,-22)+part(`
    <path d="M250 170L369 225L318 240L356 292L325 313L289 258L254 299Z" fill="#51412f"/>
    <path d="M248 162L367 218L314 232L352 286L324 304L287 250L252 290Z" fill="${paint('sand')}" stroke="#fff3da" stroke-width="2"/>
    <path d="M248 162L314 232L352 286L324 304Z" fill="#fff8e6" opacity=".24"/>`,240,52,40,-8);

  // Shared curved seams keep all three tiers flush after the entrance.
  const data = shadow(316,142)+repeat(3,i=>{
    const y=202-i*60;
    return `<g transform="translate(220 ${y})">${part(`
      <path d="M-111 0V60a111 32 0 0 0 222 0V0Z" fill="${paint(i===1?'brass':'steel')}"/>
      <ellipse rx="111" ry="32" fill="${paint('graphite')}" stroke="#ead8b8" stroke-width="1.6"/>
      ${i===2?'<ellipse rx="92" ry="23" fill="none" stroke="#e3d1b2" opacity=".32"/>':''}
      ${repeat(3,j=>`<circle cx="${54+15*j}" cy="${58-3.5*j}" r="3.5" fill="${i===1?'#302a22':'#f1d9ae'}"/>`)}
    `,i*155,0,-38)}</g>`;
  });

  const band='M166 113V92Q166 55 220 55T274 92V136Q274 168 241 168H200Q153 168 153 211V224H142Q106 224 106 171T142 118H220V113Z';
  const python = shadow(320,120)+repeat(2,i=>`
    <g transform="rotate(${i*180} 220 174)">${part(`
      <path d="${band}" fill="${i?'#795f44':'#1c1915'}" transform="translate(0 ${i?-5:5})"/>
      <path d="${band}" fill="${paint(i?'sand':'graphite')}"/>
      <circle cx="192" cy="83" r="7" fill="${i?'#483625':'#f6ead5'}"/>
    `,i*120,-34,-32,-8)}</g>`);

  const spring = shadow(315,114)+part(`
    <path d="M100 264C48 84 245 119 333 37C376 234 260 319 100 264Z" fill="${paint('graphite')}"/>
    <path d="M100 264C48 84 245 119 333 37C283 175 195 218 100 264Z" fill="${paint('sand')}"/>
    <path d="M100 264L333 37Q260 209 100 264Z" fill="#fff5df" opacity=".22"/>
    <path d="M100 264L245 213L333 37Q272 181 100 264Z" fill="#716454"/>
    ${trace('M75 290C143 220 267 219 333 37')}`,0,-14,22,-15);

  art.innerHTML=defs+[tree,web,data,python,spring]
    .map(body=>`<g class="drawing">${body}</g>`).join('');
  const drawings=[...art.querySelectorAll('.drawing')];
  let visible=false;
  function sync() {
    const index=Number(scene.dataset.chapter || 0);
    drawings.forEach((drawing,i)=>drawing.classList.toggle('active',visible && i===index));
  }
  new MutationObserver(sync).observe(scene,{attributes:true,attributeFilter:['data-chapter']});
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    sync();
  },{threshold:.08}).observe(art);
})();
