/* Bar mode: a full-screen view of the brew timer. It reads the timer and presses the timer's own
   controls; it keeps no time, plan or session of its own. Styles: bar.css. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s), box = $('#barMode'), open = $('#barBtn');
  if (!box || !open || !box.showModal) { if (open) open.hidden = true; return; }
  const el = n => box.querySelector('.bar-' + n), svg = box.querySelector('svg');
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const rescue = $('#rescue'), home = document.createComment('rescue');
  let pours = [], total = 0, said = '', C = null;

  /* ---------- the plan as weights ---------- */
  function readPlan() {
    pours = []; total = 0;
    for (const s of TIMER.steps) { const g = stepGrams(s); if (g > total) { pours.push({ at: s.at, from: total, g, end: s.at + (g - total) / POUR_RATE }); total = g; } }
  }
  const poured = t => pours.reduce((n, p) => t > p.at ? Math.max(n, Math.min(p.g, p.from + (t - p.at) * POUR_RATE)) : n, 0);

  /* ---------- chart: weight over time, and when to pour ---------- */
  function drawChart() {
    const w = svg.clientWidth, h = svg.clientHeight; C = null; svg.innerHTML = '';
    if (!box.open || !pours.length || w < 100 || h < 70) return;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    const pad = parseFloat(getComputedStyle(el('foot')).paddingLeft), rate = h > 150 ? (h > 220 ? 22 : 14) : 0, big = h > 220 ? 21 : 17;
    const L = pad, R = w - pad, base = h - 22, B = rate ? base - rate - 32 : base, T = 24 + big, win = PLAN_FINISH();
    const end = Math.max(win ? win[1] : 0, TIMER.steps.at(-1).at, pours.at(-1).end), X = t => L + Math.min(Math.max(t, 0), end) / end * (R - L), Y = g => B - g / total * (B - T);
    const pts = [[0, 0]]; for (const p of pours) pts.push([p.at, p.from], [p.end, p.g]); pts.push([end, total]);
    const path = a => a.map(([t, g], i) => (i ? 'L' : 'M') + X(t).toFixed(1) + ' ' + Y(g).toFixed(1)).join('');
    const every = [15, 30, 60, 120].find(s => end / s * 46 < R - L) || 180;
    // The same shape and dots as the recipe's own pour chart, in espresso.
    let out = `<defs><linearGradient id="barFill" x1="0" y1="${T}" x2="0" y2="${B}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#6B5D50"/><stop offset="1" stop-color="#2B2620"/></linearGradient></defs>
      <path class="plan" d="${path(pts)}V${B}H${L}Z"/><path class="fill"/><path class="axis" d="M${L} ${B}H${R}"/><path class="line" d="${path(pts)}"/><path class="aim"/>`;
    for (let t = 0; t <= end; t += every) out += `<path class="tick" d="M${X(t)} ${base}v-5"/><text x="${X(t)}" y="${base + 18}" text-anchor="${t ? X(t) > R - 14 ? 'end' : 'middle' : 'start'}">${fmt(t)}</text>`;
    if (rate) out += `<path class="axis" d="M${L} ${base}H${R}"/>`
      + pours.map(p => `<rect class="rate" x="${X(p.at)}" y="${base - rate}" width="${Math.max(2, X(p.end) - X(p.at))}" height="${rate}"/><rect class="rate-on" x="${X(p.at)}" y="${base - rate}" width="0" height="${rate}"/>`).join('');
    svg.innerHTML = out + `<path class="mark"/>`
      + pours.map(p => `<circle class="knob" cx="${X(p.end)}" cy="${Y(p.g)}" r="6"/><text class="g" style="font-size:${big}px" x="${Math.min(R - big * 1.2, Math.max(L + big * .95, X(p.end)))}" y="${Y(p.g) - 13}" text-anchor="middle">${p.g}g</text>`).join('')
      + `<circle class="dot" r="6"/><text class="name" x="${pad}" y="11">Weight</text>` + (rate ? `<text class="name" x="${pad}" y="${base - rate - 8}">Planned flow, ${POUR_RATE} g/s</text>` : '');
    C = { X, Y, B, L, base, rate, end, pts, path, q: s => svg.querySelector(s), on: [...svg.querySelectorAll('.rate-on')] };
  }
  function moveChart(t, now, aim) {
    if (!C) return;
    const at = Math.min(Math.max(t, 0), C.end), x = C.X(at), y = C.Y(now), done = [...C.pts.filter(p => p[0] < at), [at, now]];
    const d = C.path(done); C.q('.fill').setAttribute('d', done.length > 1 ? `${d}V${C.B}H${C.L}Z` : '');
    C.q('.mark').setAttribute('d', `M${x} ${y}V${C.B}` + (C.rate ? `M${x} ${C.base - C.rate}V${C.base}` : ''));
    C.q('.dot').setAttribute('cx', x); C.q('.dot').setAttribute('cy', y);
    C.q('.aim').setAttribute('d', aim ? `M${C.L} ${C.Y(aim.g)}H${C.X(aim.end)}` : '');
    C.on.forEach((r, i) => r.setAttribute('width', Math.max(0, C.X(Math.min(at, pours[i].end)) - C.X(pours[i].at))));
  }

  /* ---------- readings and words ---------- */
  const put = (n, html) => { if (n.innerHTML !== html) n.innerHTML = html; };
  const unit = (n, u) => `${n}<small>${u}</small>`, secs = n => n >= 60 ? fmt(n) : unit(n, 's');
  const name = s => htmlEsc(s.label.replace(/\s+—\s+/, ' '));
  function paint() {
    if (!box.open) return;
    const t = TIMER.elapsed, cur = currentStep(), nx = TIMER.steps.find(s => s.at > t + .001 && s.label !== 'Drawdown');
    const done = TIMER.finish != null, live = BREW_TRACE.started, win = PLAN_FINISH(), now = live ? poured(Math.max(0, t)) : 0;
    const p = pours.filter(p => p.at <= Math.max(0, t)).pop(), busy = live && !done && t >= 0 && p && now < p.g - .01;
    const window_ = win ? win[0] ? `${fmt(win[0])}–${fmt(win[1])}` : fmt(win[1]) : '';
    const lead = s => htmlEsc(s.label.split(/\s+—\s+/)[0]), grams = g => unit(Math.round(g), 'g');
    const scale = ['~' + grams(now), 'Scale now'], close = [[grams(now), 'Water in'], ...(window_ ? [[window_, done ? 'Planned finish' : 'Finish']] : [])];
    let say, reads, ending = false, aim = null;
    if (done) {
      const off = win ? TIMER.finish > win[1] ? `${Math.round(TIMER.finish - win[1])}s over plan` : win[0] && TIMER.finish < win[0] ? `${Math.round(win[0] - TIMER.finish)}s ahead of plan` : 'Right on plan' : '';
      say = off ? `Finished. ${off}` : 'Finished'; ending = true; reads = close;
    } else if (!live || t < 0) {
      const f = TIMER.steps.filter(s => s.at === 0).pop() || TIMER.steps[0], g = stepGrams(f);
      say = TIMER.steps.some(s => /ice to/i.test(s.label)) ? 'Ice in, then bloom' : g ? lead(f) : name(f); aim = pours[0];
      reads = [scale, ...(g ? [[grams(g), 'Pour to']] : []), [live ? unit(Math.ceil(-t), 's') : fmt(0), 'Start in']];
    } else if (busy) { say = lead(TIMER.steps.find(s => s.at === p.at && stepGrams(s) === p.g) || cur); aim = p; reads = [scale, [grams(p.g), 'Pour to'], [secs(Math.ceil((p.g - now) / POUR_RATE)), 'Stop in']]; }
    else if (cur && !stepGrams(cur) && cur.label !== 'Drawdown' && (!nx || t < cur.at + 6)) { say = name(cur); ending = !nx; reads = nx ? [scale, [secs(Math.ceil(nx.at - t)), 'Next in']] : close; }
    else if (nx) { const g = stepGrams(nx); say = g ? 'Wait for the next pour' : `Wait, then ${name(nx).toLowerCase()}`; reads = [scale, ...(g ? [[grams(g), 'Pour to']] : []), [secs(Math.ceil(nx.at - t)), 'Start in']]; }
    else { say = 'Let it drain'; ending = true; reads = close; }

    put(el('say'), say); put(el('num'), fmt(done ? TIMER.finish : Math.max(0, t)));
    put(el('reads'), reads.map(([v, l]) => `<div class="bar-read"><b>${v}</b><span>${l}</span></div>`).join('')); el('reads').classList.toggle('three', reads.length > 2);

    const wasEnd = !el('end').hidden; el('end').hidden = !ending; el('next').hidden = ending;
    if (ending) { const go = el('go'); put(go, done ? 'Taste and debrief' : 'Stop'); go.dataset.do = done ? 'taste' : 'finish'; }
    else put(el('next'), nx ? `<span>Next</span>${fmt(nx.at)}&ensp;${name(nx)}` : `<span>Next</span>${window_ ? `Drain, finish ${win[0] ? '' : 'by '}${window_}` : 'Let it drain'}`);
    if (wasEnd !== ending) drawChart();
    const hold = box.querySelector('[data-do=hold]'); hold.hidden = done; put(hold, TIMER.running ? 'Pause' : live ? 'Resume' : 'Start');
    const key = say + (aim ? aim.g : ''); if (key !== said) { said = key; el('live').textContent = el('say').textContent + (aim ? `, pour to ${aim.g} grams` : ''); } // spoken once per instruction
    moveChart(done ? TIMER.finish : t, now, aim);
  }

  /* ---------- open, close, controls ---------- */
  open.onclick = () => {
    // A brew already on the go carries on; otherwise this starts one.
    if (TIMER.finish != null) resetTimer();
    readPlan(); said = ''; rescue.replaceWith(home); el('end').append(rescue);
    box.showModal(); startTimer(); drawChart(); paint();
    box.querySelector('[data-do=hold]').focus({ preventScroll: true });
  };
  box.addEventListener('close', () => {
    home.replaceWith(rescue);
    // The brew is still in the page's own timer, so closing never loses it.
    $('#brewTimer').classList.add('show'); renderTimer(); open.focus({ preventScroll: true });
  });
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-do]'), act = b && b.dataset.do;
    if (act === 'close') box.close();
    if (act === 'hold') { TIMER.running ? pauseTimer() : startTimer(); paint(); }
    if (act === 'finish') finishTimer();
    if (act === 'taste') { box.close(); $('#tasteNotes').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'center' }); }
  });
  document.addEventListener('bh:tick', paint);
  document.addEventListener('bh:plan', () => { readPlan(); drawChart(); });
  new ResizeObserver(() => { if (box.open) { drawChart(); paint(); } }).observe(svg.parentElement);
})();
