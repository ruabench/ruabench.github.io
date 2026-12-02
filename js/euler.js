/* Rondo preview — Experiment II intuition: a toy ODE.
   Reasoning is treated as integrating a plan: more Euler steps follow the true path more closely,
   but every step costs wall-clock time, and on an online clock the goal keeps moving meanwhile.
   miss = |Euler endpoint − goal at the moment the plan is done|; toy score = 100 / (1 + (miss/0.25)²).
   Everything here is a toy for intuition. It is not a measured result. */
(() => {
  'use strict';
  const trajSvg = document.getElementById('eu-traj'), parSvg = document.getElementById('eu-pareto');
  if (!trajSvg || !parSvg) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  /* ---------- the toy model ---------- */
  const LEVELS = [['low', 2], ['medium', 4], ['high', 8], ['xhigh', 16], ['max', 32]];
  const REGIMES = [['Offline', 0], ['Online-Slow', .125], ['Online-Medium', .25], ['Online-Real-Time', 1]];
  const SWEEP = 100 * Math.PI / 180, A0 = 200 * Math.PI / 180, W = -SWEEP;  // clockwise rotation field
  const BASE = .4, PER_STEP = .3, U0 = .06, CM = 40;                         // s, s/step, R per s, cm per R
  const latency = N => BASE + PER_STEP * N;
  const g0 = [Math.cos(A0 - SWEEP), Math.sin(A0 - SWEEP)];
  const tan = [g0[1], -g0[0]];                                               // direction the goal travels
  const goalAt = (rho, L) => [g0[0] + tan[0] * U0 * rho * L, g0[1] + tan[1] * U0 * rho * L];
  function euler(N) {
    const pts = [[Math.cos(A0), Math.sin(A0)]], h = 1 / N;
    for (let k = 0; k < N; k++) {
      const [x, y] = pts[pts.length - 1];
      pts.push([x - h * W * y, y + h * W * x]);                              // z + h · (i·W·z)
    }
    return pts;
  }
  const PATHS = Object.fromEntries(LEVELS.map(([, N]) => [N, euler(N)]));
  function outcome(N, rho) {
    const end = PATHS[N][N], g = goalAt(rho, latency(N));
    const miss = Math.hypot(end[0] - g[0], end[1] - g[1]);
    return { N, L: latency(N), miss, drift: U0 * rho * latency(N), score: 100 / (1 + (miss / .25) ** 2) };
  }

  /* ---------- trajectory panel ---------- */
  const CX = 262, CY = 252, R = 140;
  const P = ([x, y]) => [CX + R * x, CY - R * y];
  const pts = arr => arr.map(p => P(p).map(v => v.toFixed(1)).join(',')).join(' ');
  const T = trajSvg;
  const field = el('g', { class: 'eu-field' }, T);
  for (let gx = 30; gx <= 470; gx += 34) for (let gy = 24; gy <= 390; gy += 34) {
    const x = (gx - CX) / R, y = (CY - gy) / R, r = Math.hypot(x, y);
    if (r < .35 || r > 2) continue;
    const vx = -W * y, vy = W * x, m = Math.hypot(vx, vy), L = 9;
    const dx = vx / m * L, dy = -vy / m * L;
    el('line', { x1: gx - dx / 2, y1: gy - dy / 2, x2: gx + dx / 2, y2: gy + dy / 2 }, field);
    el('circle', { cx: gx + dx / 2, cy: gy + dy / 2, r: 1.2 }, field);
  }
  const belt = [goalAt(1, -6), goalAt(1, 14)].map(P);
  el('line', { class: 'eu-belt', x1: belt[0][0], y1: belt[0][1], x2: belt[1][0], y2: belt[1][1] }, T);
  const truePts = Array.from({ length: 61 }, (_, i) => { const a = A0 - SWEEP * i / 60; return [Math.cos(a), Math.sin(a)]; });
  el('polyline', { class: 'eu-true-glow', points: pts(truePts) }, T);
  el('polyline', { class: 'eu-true', points: pts(truePts) }, T);
  const lblTrue = P([Math.cos(A0 - SWEEP * .45) * .8, Math.sin(A0 - SWEEP * .45) * .8]);
  el('text', { class: 'eu-t eu-t-true', x: lblTrue[0] + 6, y: lblTrue[1] }, T).textContent = 'true path';
  const lines = {}, ends = {};
  for (const [, N] of LEVELS) {
    lines[N] = el('polyline', { class: 'eu-euler', points: pts(PATHS[N]) }, T);
    const e = P(PATHS[N][N]);
    ends[N] = el('text', { class: 'eu-t eu-step-lbl', x: e[0] - 8, y: e[1] - 8, 'text-anchor': 'end' }, T);
    ends[N].textContent = N + ' steps';
  }
  const sel = el('polyline', { class: 'eu-euler is-on' }, T);
  const verts = el('g', { class: 'eu-verts' }, T);
  const missLine = el('line', { class: 'eu-miss' }, T);
  const missLbl = el('text', { class: 'eu-t eu-t-miss' }, T);
  const gStart = P(g0);
  el('circle', { class: 'eu-goal0', cx: gStart[0], cy: gStart[1], r: 9 }, T);
  el('text', { class: 'eu-t', x: gStart[0] + 4, y: gStart[1] + 26 }, T).textContent = 'goal when observed';
  const goal = el('rect', { class: 'eu-goal', width: 14, height: 14, rx: 2 }, T);
  const a = P(PATHS[2][0]);
  el('circle', { class: 'eu-start', cx: a[0], cy: a[1], r: 5 }, T);
  el('text', { class: 'eu-t', x: a[0] + 10, y: a[1] + 16 }, T).textContent = 'observation';

  /* ---------- pareto panel ---------- */
  const X0 = 64, X1 = 452, Y0 = 336, Y1 = 34, LMIN = .8, LMAX = 12;
  const px = L => X0 + (Math.log(L) - Math.log(LMIN)) / (Math.log(LMAX) - Math.log(LMIN)) * (X1 - X0);
  const py = s => Y0 - s / 100 * (Y0 - Y1);
  const Pp = parSvg;
  for (const s of [0, 25, 50, 75, 100]) {
    el('line', { class: s ? 'eu-grid' : 'eu-ax', x1: X0, x2: X1, y1: py(s), y2: py(s) }, Pp);
    el('text', { class: 'eu-t', x: X0 - 10, y: py(s) + 4, 'text-anchor': 'end' }, Pp).textContent = s;
  }
  el('line', { class: 'eu-ax', x1: X0, x2: X0, y1: Y0, y2: Y1 }, Pp);
  for (const L of [1, 2, 5, 10]) {
    el('line', { class: 'eu-ax', x1: px(L), x2: px(L), y1: Y0, y2: Y0 + 5 }, Pp);
    el('text', { class: 'eu-t', x: px(L), y: Y0 + 20, 'text-anchor': 'middle' }, Pp).textContent = L + ' s';
  }
  el('text', { class: 'eu-t eu-axl', x: X1, y: Y0 + 44, 'text-anchor': 'end' }, Pp).textContent = 'decision latency (wall-clock, log) →';
  el('text', { class: 'eu-t eu-axl', x: 16, y: Y1, 'text-anchor': 'end', transform: `rotate(-90 16 ${Y1})` }, Pp).textContent = 'toy score →';
  const frontier = el('polyline', { class: 'eu-front' }, Pp);
  const dots = {}, dlbl = {};
  for (const [name, N] of LEVELS) {
    const g = el('g', { class: 'eu-pt', tabindex: 0, role: 'button', 'aria-label': `${name}: ${N} Euler steps` }, Pp);
    el('circle', { class: 'eu-hit', r: 16 }, g); el('circle', { class: 'eu-dot', r: 7 }, g); el('circle', { class: 'eu-ring', r: 13 }, g);
    dlbl[N] = el('text', { class: 'eu-t eu-pt-lbl', 'text-anchor': 'start' }, g); dlbl[N].textContent = name;
    g.addEventListener('click', () => { stopAuto(); pick(N); });
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); stopAuto(); pick(N); } });
    dots[N] = g;
  }
  const bestTag = el('text', { class: 'eu-t eu-best', 'text-anchor': 'middle' }, Pp);

  /* ---------- controls + readout ---------- */
  const regBar = document.getElementById('eu-regime'), effBar = document.getElementById('eu-effort');
  regBar.innerHTML = REGIMES.map(([n, r], i) => `<button type="button" data-i="${i}">${n}<small>${tex('\\rho = ' + r)}</small></button>`).join('');
  effBar.innerHTML = LEVELS.map(([n, N]) => `<button type="button" data-n="${N}">${n}<small>${N} steps</small></button>`).join('');
  regBar.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { stopAuto(); setRegime(+b.dataset.i); } });
  effBar.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { stopAuto(); pick(+b.dataset.n); } });
  const ro = {}; for (const k of ['steps', 'lat', 'drift', 'miss', 'score']) ro[k] = document.getElementById('eu-' + k);
  const note = document.getElementById('eu-note');

  /* ---------- state ---------- */
  let regime = 3, N = 2, anim = 0, ptAnim = 0;
  let shown = Object.fromEntries(LEVELS.map(([, n]) => [n, outcome(n, REGIMES[regime][1])]));

  function placePoints(src) {
    const res = LEVELS.map(([, n]) => src[n]);
    const front = []; let best = -1;
    for (const o of res) if (o.score > best + .5) { front.push(o); best = o.score; }
    frontier.setAttribute('points', front.map(o => `${px(o.L).toFixed(1)},${py(o.score).toFixed(1)}`).join(' '));
    const top = res.reduce((a, b) => b.score > a.score ? b : a);
    for (const o of res) {
      dots[o.N].setAttribute('transform', `translate(${px(o.L).toFixed(1)},${py(o.score).toFixed(1)})`);
      dots[o.N].classList.toggle('is-dominated', !front.includes(o));
      dots[o.N].classList.toggle('is-best', o === top);
      dlbl[o.N].setAttribute('x', 18); dlbl[o.N].setAttribute('y', 4);
    }
    bestTag.setAttribute('x', px(top.L)); bestTag.setAttribute('y', py(top.score) - 22);
    bestTag.textContent = 'best here';
  }
  function setRegime(i) {
    regime = i;
    [...regBar.children].forEach((b, k) => b.classList.toggle('is-on', k === i));
    const from = shown, to = Object.fromEntries(LEVELS.map(([, n]) => [n, outcome(n, REGIMES[i][1])]));
    cancelAnimationFrame(ptAnim);
    const t0 = performance.now(), D = reduce ? 0 : 600;
    const step = now => {
      const p = D ? clamp((now - t0) / D, 0, 1) : 1, e = 1 - (1 - p) ** 3;
      shown = Object.fromEntries(LEVELS.map(([, n]) => [n, { ...to[n], score: from[n].score + (to[n].score - from[n].score) * e }]));
      placePoints(shown);
      if (p < 1) ptAnim = requestAnimationFrame(step); else shown = to;
    };
    ptAnim = requestAnimationFrame(step);
    const r = REGIMES[i][1];
    note.textContent = r === 0 ? 'Offline: the world waits, so more steps always help.'
      : r < .2 ? 'Slow clock: the goal barely moves; thinking longer still pays.'
      : r < .5 ? 'The goal drifts while the plan is computed; the best point moves left.'
      : 'Real-time: thinking too long costs more than a coarse plan.';
    pick(N, true);
  }

  function pick(n, keepFrame) {
    N = n;
    [...effBar.children].forEach(b => b.classList.toggle('is-on', +b.dataset.n === n));
    for (const [, k] of LEVELS) { lines[k].classList.toggle('is-dim', k !== n); ends[k].classList.toggle('is-on', k === n); dots[k].classList.toggle('is-sel', k === n); }
    const rho = REGIMES[regime][1], o = outcome(n, rho), path = PATHS[n];
    verts.innerHTML = '';
    const vEls = path.map(p => { const q = P(p); return el('circle', { cx: q[0].toFixed(1), cy: q[1].toFixed(1), r: n > 16 ? 1.6 : 2.6 }, verts); });
    cancelAnimationFrame(anim);
    const t0 = performance.now(), D = reduce || keepFrame ? 0 : 280 + 70 * n;
    const frame = now => {
      const p = D ? clamp((now - t0) / D, 0, 1) : 1, f = p * n, k = Math.floor(f);
      const shownPts = path.slice(0, k + 1);
      if (k < n) { const a = path[k], b = path[k + 1], u = f - k; shownPts.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]); }
      sel.setAttribute('points', pts(shownPts));
      vEls.forEach((v, i) => v.classList.toggle('is-on', i <= k));
      const g = P(goalAt(rho, o.L * p));
      goal.setAttribute('x', (g[0] - 7).toFixed(1)); goal.setAttribute('y', (g[1] - 7).toFixed(1));
      ro.steps.textContent = `${Math.min(n, k)} / ${n}`;
      ro.lat.textContent = (o.L * p).toFixed(1) + ' s';
      ro.drift.textContent = Math.round(o.drift * p * CM) + ' cm';
      const done = p >= 1;
      ro.miss.textContent = done ? Math.round(o.miss * CM) + ' cm' : '…';
      ro.score.textContent = done ? Math.round(o.score) : '…';
      missLine.style.opacity = missLbl.style.opacity = done ? 1 : 0;
      if (done) {
        const e = P(path[n]);
        missLine.setAttribute('x1', e[0]); missLine.setAttribute('y1', e[1]); missLine.setAttribute('x2', g[0]); missLine.setAttribute('y2', g[1]);
        missLbl.setAttribute('x', Math.max(e[0], g[0]) + 14); missLbl.setAttribute('y', Math.min(e[1], g[1]) - 10);
        missLbl.textContent = `miss ${Math.round(o.miss * CM)} cm`;
        if (autoOn) autoT = setTimeout(nextAuto, 1500);
      } else anim = requestAnimationFrame(frame);
    };
    anim = requestAnimationFrame(frame);
  }

  /* ---------- autoplay: walk through the five levels while visible, until the reader takes over ---------- */
  let autoOn = !reduce, autoT = 0, visible = false;
  function nextAuto() {
    if (!autoOn || !visible) return;
    const i = LEVELS.findIndex(([, n]) => n === N);
    pick(LEVELS[(i + 1) % LEVELS.length][1]);
  }
  function stopAuto() { autoOn = false; clearTimeout(autoT); }
  new IntersectionObserver(([e]) => {
    const was = visible; visible = e.isIntersecting;
    if (visible && !was && autoOn) { clearTimeout(autoT); pick(N); }
  }, { threshold: .35 }).observe(document.getElementById('euler'));

  // debug: ?eu=0,32 opens on clock 0 (Offline) with 32 steps, no autoplay (screenshots)
  const dbg = new URLSearchParams(location.search).get('eu');
  if (dbg) { const [ri, n] = dbg.split(',').map(Number); stopAuto(); N = n; setRegime(ri); }
  else setRegime(3);
  placePoints(shown);
})();
