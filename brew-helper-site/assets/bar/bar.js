/* Bar mode: a full-screen view of the brew timer. It reads the timer and presses the timer's own
   controls; it keeps no time, plan or session of its own. Styles: bar.css. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s), box = $('#barMode'), open = $('#barBtn');
  if (!box || !open || !box.showModal) { if (open) open.hidden = true; return; }
  const el = n => box.querySelector('.bar-' + n), canvas = box.querySelector('canvas');
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const rescue = $('#rescue'), home = document.createComment('rescue');
  let W = 0, H = 0, num = 130, topY = 0, pours = [], total = 0, level = 0, pouring = 0, said = '', raf = 0, streamX = 0;

  /* ---------- the plan as weights ---------- */
  function readPlan() {
    pours = []; total = 0;
    for (const s of TIMER.steps) { const g = stepGrams(s); if (g > total) { pours.push({ at: s.at, from: total, g }); total = g; } }
    el('marks').innerHTML = pours.map(() => '<div></div>').join('');
  }
  const poured = t => pours.reduce((n, p) => t > p.at ? Math.max(n, Math.min(p.g, p.from + (t - p.at) * POUR_RATE)) : n, 0);
  const yOf = g => H - (total ? g / total : 0) * (H - topY);

  function size() {
    W = box.clientWidth; H = box.clientHeight;
    num = Math.min(W * .34, H * .235);
    box.style.setProperty('--num', num + 'px');
    topY = 78 + num + Math.min(34, H * .05);
    // The stream falls between the two buttons, clear of every word.
    const b = [...box.querySelectorAll('.bar-top button')].map(b => b.getBoundingClientRect()); streamX = W < 640 ? (b[0].right + b[1].left) / 2 : W * .7;
    scene.size(); paint();
  }

  /* ---------- words ---------- */
  const put = (n, html) => { if (n.innerHTML !== html) n.innerHTML = html; };
  const secs = n => n >= 60 ? fmt(n) : `${n}<small>s</small>`;
  function paint() {
    if (!box.open) return;
    const t = TIMER.elapsed, cur = currentStep(), nx = TIMER.steps.find(s => s.at > t + .001 && s.label !== 'Drawdown');
    const done = TIMER.finish != null, live = BREW_TRACE.started, win = PLAN_FINISH(), now = live ? poured(Math.max(0, t)) : 0;
    const p = pours.filter(p => p.at <= Math.max(0, t)).pop(), busy = live && !done && t >= 0 && p && now < p.g - .01;
    let say, big, left = '', words = false, at = now, ending = false;
    const verb = s => /bloom/i.test(s.label) ? 'Bloom to' : /close valve/i.test(s.label) ? 'Close valve, pour to' : /fill/i.test(s.label) ? 'Fill to' : 'Pour to';
    const grams = g => `${g}<small>g</small>`;
    if (done) { say = 'Finished at'; big = fmt(TIMER.finish); ending = true; }
    else if (!live || t < 0) {
      const f = TIMER.steps.filter(s => s.at === 0).pop() || TIMER.steps[0], g = stepGrams(f);
      say = g ? (TIMER.steps.some(s => /ice to/i.test(s.label)) ? 'Ice in, then ' + verb(f).toLowerCase() : verb(f)) : 'First'; big = g ? grams(g) : htmlEsc(f.label); words = !g; at = g || total * .5;
      left = live ? String(Math.ceil(-t)) : '';
    } else if (busy) { say = verb(cur && stepGrams(cur) ? cur : TIMER.steps.find(s => s.at === p.at)); big = grams(p.g); left = secs(Math.ceil((p.g - now) / POUR_RATE)); at = p.g; }
    else if (cur && !stepGrams(cur) && cur.label !== 'Drawdown' && (nx ? t < cur.at + 6 : true)) { say = 'Now'; big = htmlEsc(cur.label); words = true; ending = !nx; }
    else if (nx) { const g = stepGrams(nx); say = g ? `${verb(nx)} ${g}g in` : `${htmlEsc(nx.label)} in`; big = secs(Math.ceil(nx.at - t)); }
    else { say = 'Let it drain'; big = fmt(t); ending = true; }

    el('clock').textContent = t < 0 ? '0:00' : fmt(done ? TIMER.finish : t);
    el('clock').style.visibility = ending && !words ? 'hidden' : '';
    put(el('say'), say); put(el('num'), big); put(el('left'), left);
    el('num').classList.toggle('words', words);
    el('num').style.fontSize = words ? Math.min(num * .5, W * .12) + 'px' : '';
    // Words need room above the line even when the glass is nearly empty or completely full.
    const y = Math.round(Math.min(H - 14, Math.max(topY, yOf(at))));
    el('line').style.transform = `translateY(${y}px)`;
    el('line').style.background = busy || t < 0 || !live ? '' : 'none';

    const sy = yOf(now);
    el('now').textContent = `Scale near ${Math.round(now)}g`;
    el('now').style.transform = `translateY(${Math.round(sy + 26)}px)`;
    el('now').classList.toggle('off', !busy || H - sy < 56);
    [...el('marks').children].forEach((m, i) => {
      const q = pours[i], my = yOf(q.g);
      put(m, q.at > t || !live ? `<span>${q.g}g<br>${fmt(q.at)}</span>` : `<span>${q.g}g</span>`);
      m.style.transform = `translateY(${Math.round(my)}px)`;
      // The line being filled to, and anything the big words already cover, needs no second mark.
      m.classList.toggle('off', Math.abs(my - y) < 4 || (my < y && my > y - num * .62 && !!left) || ending || H - my < 14);
    });

    const end = el('end'); end.hidden = !ending;
    if (ending) {
      end.style.transform = `translateY(${y + 26}px)`;
      const w = win && (win[0] ? `between ${fmt(win[0])} and ${fmt(win[1])}` : `by ${fmt(win[1])}`);
      put(end.firstElementChild, done
        ? win ? TIMER.finish > win[1] ? `${Math.round(TIMER.finish - win[1])}s over the plan.` : win[0] && TIMER.finish < win[0] ? `${Math.round(win[0] - TIMER.finish)}s ahead of the plan.` : 'Right on plan.' : 'Saved to this brew.'
        : `${w ? `Should finish ${w}. ` : ''}Tap ${finishWord()} when ${finishWord() === 'Pressed' ? 'you are done' : 'it stops dripping'}.`);
      const go = box.querySelector('.bar-go'); go.textContent = done ? 'Taste and debrief' : finishWord(); go.dataset.do = done ? 'taste' : 'finish';
    }
    const hold = box.querySelector('[data-do=hold]'); hold.hidden = done; hold.textContent = TIMER.running ? 'Pause' : live ? 'Resume' : 'Start';
    const line = `${say} ${el('num').textContent}`; // spoken once for each new instruction, not every second
    const key = say + (busy || t < 0 ? big : ''); if (key !== said) { said = key; el('live').textContent = line; }
    level = sy; pouring = busy && TIMER.running ? 1 : 0;
    if (calm.matches) scene.draw(0);
  }

  /* ---------- the glass: café behind, coffee in front ---------- */
  const scene = (() => {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false }), none = { size() {}, draw() {}, photo() {} };
    if (!gl) return flat();
    const FRAG = `#version 300 es
precision highp float;
uniform vec2 R; uniform float Y,P,T,S,A; uniform sampler2D I; out vec4 o;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
// the café, fitted like the page behind it, with the soft focus of something beyond the glass
vec3 cafe(vec2 p,float b){
  float r=R.x/R.y; vec2 k=r>A?vec2(1.,A/r):vec2(r/A,1.); vec2 u=p/R;
  u=vec2(.5+(u.x-.5)*k.x,(1.-k.y)*.7+u.y*k.y); vec3 c=vec3(0.);
  for(int i=0;i<16;i++){float a=float(i)*2.4,q=sqrt((float(i)+.5)/16.)*b;c+=textureLod(I,u+vec2(cos(a),sin(a))*q/R*k,b>10.?3.2:1.).rgb;}
  return c/16.;
}
float wave(float x){
  float d=abs(x-S);
  return sin(x*.011+T*1.1)*(1.2+P*1.6)+sin(x*.027-T*1.7)*(.6+P*1.1)+sin(d*.085-T*9.)*exp(-d/120.)*4.5*P;
}
void main(){
  vec2 p=vec2(gl_FragCoord.x,R.y*DPR-gl_FragCoord.y)/DPR;
  float edge=exp(-min(p.x,R.x-p.x)/9.)*6.,f=Y+wave(p.x)-edge,band=clamp(R.x*.016,9.,16.),bk=Y-band+wave(p.x+140.)*.45-edge*.5;
  vec3 c=cafe(p,5.);
  // stream
  float sw=2.6+n(vec2(p.y*.02-T*5.,3.))*1.6, sx=S+sin(p.y*.012-T*6.)*1.1, e=(p.x-sx)/sw;
  if(P>.01&&p.y<f&&abs(e)<1.){float g=sqrt(1.-e*e);vec3 s=cafe(p+vec2(e*60.,0.),3.)*vec3(1.1,.55,.24)+vec3(.30,.12,.035)*g+vec3(1.,.8,.55)*smoothstep(.35,.0,abs(e+.4))*.55;c=mix(c,s,P*smoothstep(1.,.7,abs(e)));}
  if(Y<R.y-.5&&p.y>bk-1.){
    vec3 air=c;
    if(p.y<f){ // the top of the coffee, seen at a low angle: it mirrors the sky
      float v=(p.y-bk)/max(f-bk,1.);
      vec3 m=cafe(vec2(p.x+sin(p.y*1.3+T*2.)*5.,max(0.,Y-90.-v*160.)),12.);
      c=mix(m*vec3(1.15,.86,.70),vec3(.34,.15,.06),.12+.5*v)+vec3(.8,.5,.28)*smoothstep(.2,0.,v)*.16;
    }else{
      float d=p.y-f;
      vec2 q=p+vec2(sin(p.y*.017+T*.35)*9.+sin(p.x*.013-T*.22)*13.,-34.-d*.12+sin(p.x*.021+T*.3)*6.);
      vec3 b=cafe(q,30.);
      float thick=.62+d/620.;
      float l=dot(b,vec3(.3,.55,.15)); b=mix(vec3(l),b,.45);
      c=b*1.45*exp(-vec3(.85,1.75,2.9)*thick);
      c+=vec3(.36,.145,.045)*exp(-d/64.)*.6+vec3(.075,.030,.015);
      float x=abs(p.x-S); // the pour lights up the coffee where it lands
      c+=vec3(.62,.27,.08)*P*exp(-x/(16.+d*.30))*exp(-d/130.)*(.55+.6*n(vec2(p.x*.07,d*.05-T*3.)));
      vec2 g=vec2(p.x*.075,(d-T*-16.)*.075),id=floor(g);float r0=h(id);
      if(P>.01&&r0>.86&&x<46.+d*.25&&d<190.){float bb=length(fract(g)-.5-vec2(r0-.93,0.)*3.);c+=vec3(.9,.6,.32)*smoothstep(.17,.13,bb)*smoothstep(.06,.13,bb)*.5*P*(1.-d/190.);}
    }
    c=mix(air,c,smoothstep(bk-.8,bk+.8,p.y));
    c+=vec3(1.,.72,.42)*exp(-(p.y-f)*(p.y-f)/1.5)*.6; // lit front edge
  }
  o=vec4(c+(h(gl_FragCoord.xy)-.5)/255.,1.);
}`;
    let dpr = 1, prog, U, tex, aspect = 1, shown = null;
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x; };
    const build = () => {
      prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}'));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG.replaceAll('DPR', dpr.toFixed(4)))); gl.linkProgram(prog); gl.useProgram(prog);
      U = Object.fromEntries(['R', 'Y', 'P', 'T', 'S', 'A', 'I'].map(k => [k, gl.getUniformLocation(prog, k)]));
    };
    const photo = () => {
      const img = $('#bh-bg'), got = img.naturalWidth > 0, iw = got ? img.naturalWidth : 9, ih = got ? img.naturalHeight : 16;
      const small = document.createElement('canvas'), k = 900 / Math.max(iw, ih);
      small.width = iw * k; small.height = ih * k; aspect = small.width / small.height;
      const x = small.getContext('2d'); x.imageSmoothingQuality = 'high';
      // Picture still on its way: a plain dusk stands in, and the café takes over when it lands.
      if (got) x.drawImage(img, 0, 0, small.width, small.height);
      else { const g = x.createLinearGradient(0, 0, 0, small.height); g.addColorStop(0, '#2A2F4A'); g.addColorStop(.5, '#8A6A78'); g.addColorStop(1, '#3A2A24'); x.fillStyle = g; x.fillRect(0, 0, small.width, small.height); }
      tex = tex || gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, small); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.MIRRORED_REPEAT);
    };
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); prog = tex = null; });
    canvas.addEventListener('webglcontextrestored', () => { photo(); build(); gl.viewport(0, 0, canvas.width, canvas.height); });
    let flow = 0, y = null;
    return {
      photo() { photo(); y = null; flow = 0; },
      size() {
        const d = Math.min(devicePixelRatio || 1, 1.5); canvas.width = Math.round(W * d); canvas.height = Math.round(H * d);
        if (!prog || d !== dpr) { dpr = d; build(); } gl.viewport(0, 0, canvas.width, canvas.height);
      },
      draw(t) {
        if (!prog || !tex) return;
        const still = calm.matches; y = y == null || still ? level : y + (level - y) * .16; flow = still ? 0 : flow + (pouring - flow) * .12;
        gl.uniform2f(U.R, W, H); gl.uniform1f(U.Y, y); gl.uniform1f(U.P, flow); gl.uniform1f(U.T, still ? 0 : t); gl.uniform1f(U.S, streamX); gl.uniform1f(U.A, aspect); gl.uniform1i(U.I, 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    };
    // No WebGL: the same picture and a plain body of coffee, still rising to the line.
    function flat() {
      const c = canvas.getContext('2d');
      return { photo() {}, size() { canvas.width = W; canvas.height = H; }, draw() {
        const img = $('#bh-bg'), k = Math.max(W / img.naturalWidth, H / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k;
        if (img.naturalWidth) c.drawImage(img, (W - w) / 2, (H - h) * .7, w, h);
        c.fillStyle = 'rgba(58,24,9,.9)'; c.fillRect(0, level, W, H - level); c.fillStyle = '#C98A5A'; c.fillRect(0, level, W, 2);
      } };
    }
  })();
  function loop(t) { if (!box.open) return; if (!calm.matches) scene.draw(t / 1000 % 3600); raf = requestAnimationFrame(loop); }

  /* ---------- open, close, controls ---------- */
  open.onclick = () => {
    // A brew already on the go carries on; otherwise this starts one.
    if (TIMER.finish != null) resetTimer();
    readPlan(); said = ''; rescue.replaceWith(home); el('end').append(rescue);
    box.showModal(); scene.photo(); size(); startTimer(); raf = requestAnimationFrame(loop);
    box.querySelector('[data-do=hold]').focus({ preventScroll: true });
  };
  box.addEventListener('close', () => {
    cancelAnimationFrame(raf); home.replaceWith(rescue);
    // The brew is still in the page's own timer, so closing never loses it.
    $('#brewTimer').classList.add('show'); renderTimer(); $('#barBtn').focus({ preventScroll: true });
  });
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-do]'), act = b && b.dataset.do; if (!b) return;
    if (act === 'close') box.close();
    if (act === 'hold') { TIMER.running ? pauseTimer() : startTimer(); paint(); }
    if (act === 'finish') finishTimer();
    if (act === 'taste') { box.close(); $('#tasteNotes').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'center' }); }
  });
  document.addEventListener('bh:tick', paint);
  document.addEventListener('bh:plan', readPlan);
  $('#bh-bg').addEventListener('load', () => { if (box.open) { scene.photo(); paint(); } });
  addEventListener('resize', () => box.open && size());
})();
