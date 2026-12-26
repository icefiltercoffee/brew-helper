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
    const pad = parseFloat(getComputedStyle(el('foot')).paddingLeft), rate = h > 150 ? (h > 220 ? 26 : 16) : 0;
    const L = pad + 34, R = w - pad - 6, base = h - 22, B = rate ? base - rate - 32 : base, T = 30, win = PLAN_FINISH();
    const end = Math.max(win ? win[1] : 0, TIMER.steps.at(-1).at, pours.at(-1).end), X = t => L + Math.min(Math.max(t, 0), end) / end * (R - L), Y = g => B - g / total * (B - T);
    const pts = [[0, 0]]; for (const p of pours) pts.push([p.at, p.from], [p.end, p.g]); pts.push([end, total]);
    const path = a => a.map(([t, g], i) => (i ? 'L' : 'M') + X(t).toFixed(1) + ' ' + Y(g).toFixed(1)).join('');
    const every = [15, 30, 60, 120].find(s => end / s * 46 < R - L) || 180;
    let out = `<defs><linearGradient id="barFill" x1="0" y1="${T}" x2="0" y2="${B}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#F29363" stop-opacity=".5"/><stop offset="1" stop-color="#F29363" stop-opacity=".12"/></linearGradient></defs>
      <path class="axis" d="M${L} ${T - 6}V${B}H${R}"/>`;
    let last = B + 4; // marks at the plan's own weights; one that would touch its neighbour is left out
    for (const g of [total, ...pours.map(p => p.g).reverse(), 0].filter((g, i, a) => a.indexOf(g) === i).sort((a, b) => a - b)) {
      const y = Y(g); if (g && last - y < 17 && g !== total) continue; last = y;
      out += `<path class="tick" d="M${L} ${y}h6"/><text x="${L - 8}" y="${y + 5}" text-anchor="end">${g}</text>`;
    }
    for (let t = 0; t <= end; t += every) out += `<path class="tick" d="M${X(t)} ${base}v-5"/><text x="${X(t)}" y="${base + 18}" text-anchor="${t ? X(t) > R - 14 ? 'end' : 'middle' : 'start'}">${fmt(t)}</text>`;
    out += `<path class="plan" d="${path(pts)}"/><path class="fill"/><path class="done"/><path class="aim"/>`;
    if (rate) out += `<path class="axis" d="M${L} ${base}H${R}"/><text x="${L - 8}" y="${base - rate / 2 + 5}" text-anchor="end">${POUR_RATE}</text>`
      + pours.map(p => `<rect class="rate" x="${X(p.at)}" y="${base - rate}" width="${Math.max(2, X(p.end) - X(p.at))}" height="${rate}"/><rect class="rate-on" x="${X(p.at)}" y="${base - rate}" width="0" height="${rate}"/>`).join('');
    svg.innerHTML = out + `<path class="mark"/><path class="flag"/><circle class="dot" r="5"/><text class="name w" x="${pad}" y="12">Weight (g)</text>`
      + (rate ? `<text class="name f" x="${pad}" y="${base - rate - 6}">Planned flow (g/s)</text>` : '');
    C = { X, Y, T, B, L, base, end, pts, path, q: s => svg.querySelector(s), on: [...svg.querySelectorAll('.rate-on')] };
  }
  function moveChart(t, now, aim) {
    if (!C) return;
    const at = Math.min(Math.max(t, 0), C.end), x = C.X(at), y = C.Y(now), done = [...C.pts.filter(p => p[0] < at), [at, now]];
    const d = C.path(done); C.q('.done').setAttribute('d', done.length > 1 ? d : ''); C.q('.fill').setAttribute('d', done.length > 1 ? `${d}V${C.B}H${C.L}Z` : '');
    C.q('.mark').setAttribute('d', `M${x} ${C.T - 8}V${C.base}`); C.q('.flag').setAttribute('d', `M${x - 5} ${C.T - 15}h10l-5 7z`);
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
    let say, big, words = false, ending = false, second = ['', ''], aim = null;
    const lead = s => htmlEsc(s.label.split(/\s+—\s+/)[0]) + ', up to';
    if (done) {
      const off = win ? TIMER.finish > win[1] ? `${Math.round(TIMER.finish - win[1])}s over plan` : win[0] && TIMER.finish < win[0] ? `${Math.round(win[0] - TIMER.finish)}s ahead of plan` : 'Right on plan' : '';
      say = off ? `Finished. ${off}` : 'Finished'; big = fmt(TIMER.finish); ending = true; second = window_ ? [window_, 'Planned finish'] : ['', ''];
    } else if (!live || t < 0) {
      const f = TIMER.steps.filter(s => s.at === 0).pop() || TIMER.steps[0], g = stepGrams(f), ice = TIMER.steps.find(s => /ice to/i.test(s.label));
      say = ice ? 'Ice in, then bloom up to' : g ? lead(f) : 'First'; big = g ? unit(g, 'g') : name(f); words = !g; aim = pours[0];
      second = [live ? unit(Math.ceil(-t), 's') : fmt(0), 'Start in'];
    } else if (busy) { say = lead(TIMER.steps.find(s => s.at === p.at && stepGrams(s) === p.g) || cur); big = unit(p.g, 'g'); aim = p; second = [secs(Math.ceil((p.g - now) / POUR_RATE)), 'Stop in']; }
    else if (cur && !stepGrams(cur) && cur.label !== 'Drawdown' && (!nx || t < cur.at + 6)) { say = 'Now'; big = name(cur); words = true; ending = !nx; second = nx ? [secs(Math.ceil(nx.at - t)), 'Next in'] : window_ ? [window_, 'Finish'] : [fmt(t), 'Time']; }
    else if (nx) { const g = stepGrams(nx); say = g ? 'Next pour in' : `${name(nx)} in`; big = secs(Math.ceil(nx.at - t)); second = g ? [unit(g, 'g'), 'Then pour to'] : ['', '']; }
    else { say = 'Let it drain'; big = fmt(t); ending = true; second = window_ ? [window_, 'Finish'] : ['', '']; }

    const water = busy || t < 0 || !live;
    box.classList.toggle('pour', water && !done);
    el('clock').textContent = fmt(done ? TIMER.finish : t);
    // Once the big number is the clock, the small one would only repeat it.
    el('clock').style.visibility = ending && !words ? 'hidden' : '';
    put(el('say'), say); put(el('num'), big); el('num').classList.toggle('words', words);
    const [a, b] = box.querySelectorAll('.bar-read');
    put(a.children[0], unit(Math.round(now), 'g')); put(a.children[1], ending || done ? 'Water in' : 'Scale now, about');
    put(b.children[0], second[0]); put(b.children[1], second[1]); b.style.visibility = second[0] ? '' : 'hidden';

    const wasEnd = !el('end').hidden; el('end').hidden = !ending; el('next').hidden = ending;
    if (ending) { const go = el('go'); put(go, done ? 'Taste and debrief' : finishWord()); go.dataset.do = done ? 'taste' : 'finish'; }
    else put(el('next'), nx ? `<span>Next</span>${fmt(nx.at)}&ensp;${name(nx)}` : `<span>Next</span>${window_ ? `Drain, finish ${win[0] ? '' : 'by '}${window_}` : 'Let it drain'}`);
    if (wasEnd !== ending) drawChart();
    const hold = box.querySelector('[data-do=hold]'); hold.hidden = done; put(hold, TIMER.running ? 'Pause' : live ? 'Resume' : 'Start');
    const key = say + (water ? big : ''); if (key !== said) { said = key; el('live').textContent = `${say} ${el('num').textContent}`; } // spoken once per instruction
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
