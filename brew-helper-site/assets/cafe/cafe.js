/* The café as a menu, the site menu and the pour line. Links and pictures only:
   nothing here owns or changes the brew session. Styles: cafe.css. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

  /* ---------- labels pinned to the picture ---------- */
  const menu = $('#cafeMenu'), img = $('#bh-bg'), scene = $('#bh-scene'), dock = $('#bhMenu');
  // Where each object sits, as a share of the picture: [landscape, portrait].
  const SPOT = {
    brew: [[.2328, .692], [.497, .695]],
    taste: [[.346, .830], [.81, .835]],
    notes: [[.547, .870], [.17, .487]],
    map: [[.828, .464], [.70, .467]]
  };
  // The opening words, line by line, where they sit before any scrolling.
  const words = () => $$('.bh-hero .kick,.bh-hero h1,.bh-hero p,.bh-hero .bh-cue>span').flatMap(e => {
    const r = document.createRange(); r.selectNodeContents(e);
    return (e.childNodes.length ? [...r.getClientRects()] : [e.getBoundingClientRect()]).filter(b => b.width)
      .map(b => ({ l: b.left, r: b.right, t: b.top + scrollY, b: b.bottom + scrollY }));
  });
  const GAP = 6, clash = (a, b) => a.l < b.r + GAP && b.l < a.r + GAP && a.t < b.b + GAP && b.t < a.b + GAP;
  function pin() {
    if (!img.naturalWidth) return;
    const w = scene.clientWidth, h = scene.clientHeight, tall = img.currentSrc.includes('mobile') ? 1 : 0;
    const k = Math.max(w / img.naturalWidth, h / img.naturalHeight), W = img.naturalWidth * k, H = img.naturalHeight * k;
    const taken = words();
    for (const a of menu.children) {
      const [x, y] = SPOT[a.dataset.spot][tall], label = a.lastElementChild, half = a.offsetWidth / 2, tag = label.offsetHeight;
      const px = Math.min(w - half - 12, Math.max(half + 12, (w - W) * .5 + x * W)), py = Math.min(h - 26, (h - H) * .7 + y * H);
      const at = top => ({ l: px - label.offsetWidth / 2, r: px + label.offsetWidth / 2, t: top, b: top + tag });
      const over = at(py - 22 - tag), under = at(py + 22);
      // The label sits above its light, or below it when words are already there.
      const flip = taken.some(t => clash(over, t)) && under.b < h && !taken.some(t => clash(under, t));
      a.classList.toggle('under', flip); taken.push(flip ? under : over);
      a.style.transform = `translate(${Math.round(px - half)}px,${Math.round(flip ? py - 22 : py - a.offsetHeight + 22)}px)`;
    }
    menu.classList.add('set');
  }
  img.addEventListener('load', pin); addEventListener('resize', pin); document.fonts?.ready.then(pin); pin();

  const visit = e => {
    const a = e.target.closest('a'); if (!a) return;
    e.preventDefault();
    if (a.dataset.tab) $('#tg-t-' + a.dataset.tab)?.click();
    const to = $(a.hash);
    to.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
    to.tabIndex = -1; to.style.outline = 'none'; to.focus({ preventScroll: true });
  };
  menu.onclick = visit;
  // Folded, the site menu shows one name; the first tap opens it, the next one travels.
  dock.onclick = e => {
    if (!dock.classList.contains('fold')) return visit(e);
    e.preventDefault(); reading = false; scrolled();
  };

  const faq = $('#faqBtn'), spots = $$('#bhMenu a').map(a => [a, $(a.hash)]);
  let lastY = scrollY, reading = false;
  function scrolled() {
    const top = scrollY < innerHeight * .18;
    // On a phone the menu folds to the current section while reading down, and opens on the way up.
    if (Math.abs(scrollY - lastY) > 6) { reading = innerWidth <= 640 && scrollY > lastY; lastY = scrollY; }
    menu.classList.toggle('away', !top); dock.classList.toggle('away', top); faq.classList.toggle('mini', !top);
    const here = spots.filter(([, s]) => s.getBoundingClientRect().top < innerHeight * .5).pop();
    for (const [a] of spots) here && a === here[0] ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current');
    const fold = reading && !dock.querySelector('a:focus-visible'), shown = here ? here[0] : spots[0][0];
    dock.classList.toggle('fold', fold);
    for (const [a] of spots) {
      a.classList.toggle('shown', a === shown);
      if (fold && a === shown) { a.setAttribute('aria-expanded', 'false'); a.setAttribute('aria-label', a.textContent + ', show all sections'); }
      else { a.removeAttribute('aria-expanded'); a.removeAttribute('aria-label'); }
    }
  }
  addEventListener('scroll', scrolled, { passive: true }); scrolled();

  /* ---------- pour line: water added over time, from the committed plan ---------- */
  const fig = $('#pourLine'), svg = fig.querySelector('svg'); let X = null;
  function draw() {
    const plan = CURRENT_PLAN, steps = TIMER.steps, end0 = steps.at(-1);
    // Draw only real numbers: every step needs its own clock time, and at least two need a weight.
    const ok = plan && steps.length > 1 && plan.steps.every(s => parseClock(s.m) != null) && steps.filter(stepGrams).length > 1;
    fig.hidden = !ok; X = null; if (!ok) return;
    const w = fig.clientWidth; if (!w) return;
    const win = PLAN_FINISH(), h = w < 520 ? 190 : 210, pad = 26, floor = h - 30, small = w < 520;
    const pours = []; let had = 0;
    for (const s of steps) { const g = stepGrams(s); if (g > had) { pours.push({ i: s.i, at: s.at, from: had, g, done: s.at + (g - had) / POUR_RATE }); had = g; } }
    const end = Math.max(win ? win[1] : 0, end0.at, pours.at(-1).done);
    X = t => pad + Math.min(t, end) / end * (w - pad * 2); X.h = [18, floor];
    const Y = g => floor - g / had * (floor - 44);
    let d = `M${X(pours[0].at)} ${floor}`;
    for (const p of pours) d += `L${X(p.at)} ${Y(p.from)}L${X(p.done)} ${Y(p.g)}`;
    d += `L${X(end)} ${Y(had)}`;
    let lastT = -99;
    const time = (t, anchor = 'middle') => { const x = X(t); if (x - lastT < 40) return ''; lastT = x; return `<text class="t" x="${x}" y="${h - 8}" text-anchor="${anchor}">${fmt(t)}</text>`; };
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.setAttribute('aria-label', 'Water added over time: ' + pours.map(p => `${p.g} grams from ${fmt(p.at)}`).join(', ') + (win ? `. Finish by ${fmt(win[1])}.` : '.'));
    svg.innerHTML = `<defs><linearGradient id="pourFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C98A5A" stop-opacity=".55"/><stop offset="1" stop-color="#7A3A18" stop-opacity=".75"/></linearGradient></defs>
      <path class="water" d="${d}L${X(end)} ${floor}Z"/><line class="floor" x1="${pad}" x2="${w - pad}" y1="${floor}" y2="${floor}"/><path class="edge" d="${d}"/>`
      + pours.map(p => `<g class="stop" data-i="${p.i}"><rect x="${X(p.done) - 22}" y="${Y(p.g) - 34}" width="${small ? 56 : 78}" height="58" fill="transparent"/><circle cx="${X(p.done)}" cy="${Y(p.g)}" r="6.5"/><text class="g" x="${X(p.done)}" y="${Y(p.g) - 14}" text-anchor="middle">${p.g}g</text></g>`).join('')
      + pours.map(p => time(p.at)).join('') + (win ? time(win[1]) : '') + '<line class="now" id="pourNow" visibility="hidden"/>';
    fig.querySelector('figcaption').textContent = `Tap a pour to see why. Pours are drawn at ${POUR_RATE} g a second, like the timer.`;
    tick();
  }
  function tick() {
    const n = $('#pourNow'); if (!n || !X) return;
    const on = BREW_TRACE.started && TIMER.elapsed >= 0, x = X(TIMER.finish ?? TIMER.elapsed);
    n.setAttribute('visibility', on ? 'visible' : 'hidden');
    if (on) { n.setAttribute('x1', x); n.setAttribute('x2', x); n.setAttribute('y1', X.h[0]); n.setAttribute('y2', X.h[1]); }
  }
  svg.onclick = e => {
    const s = e.target.closest('.stop'); if (!s) return;
    const row = $$('#steps .step-row')[+s.dataset.i], open = !row.classList.contains('open');
    $$('#steps .step-row').forEach(r => r.classList.toggle('open', r === row && open));
    svg.querySelectorAll('.stop').forEach(x => x.classList.toggle('on', x === s && open));
    if (open) row.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'nearest' });
  };
  document.addEventListener('bh:plan', draw); document.addEventListener('bh:tick', tick);
  let width = 0; const fit = new ResizeObserver(() => { const w = fig.parentElement.clientWidth; if (w !== width) { width = w; draw(); } }); fit.observe(fig.parentElement);
})();
