/* Rondo preview — "Same agent. Same thought. Four clocks."
   A toy model (not measured data): a parcel moves at v through a reach window. The agent observes,
   reasons for L seconds of wall-clock time, then grasps where it last saw the parcel, corrected
   only for its own motion time. Simulation time advances at rho × wall time while it reasons
   (offline: not at all). All four lanes share one wall-clock axis. */
(() => {
  'use strict';
  const R = window.RondoScenes, COL = R.COL, clamp = R.clamp;
  const MODES = [
    { name: 'Offline', sub: 'step-based · world paused while reasoning', rho: 0 },
    { name: 'Online-Slow', sub: 'ρ = 0.10 · placeholder', rho: 0.10 },
    { name: 'Online-Medium', sub: 'ρ = 0.30 · placeholder', rho: 0.30 },
    { name: 'Online-Real-Time', sub: 'ρ = 1', rho: 1 },
  ];
  const V = 0.25, X0 = 0.6, XMAX = 1.6, TOL = 0.06, ACT = 0.8, MAX_TRIES = 6;
  const XMIN_VIEW = 0.35, XMAX_VIEW = 1.85;

  function schedule(L, rho) {
    const segs = []; let tw = 0, ts = 0, tries = 0, outcome = 'late';
    const x = s => X0 + V * s;
    while (tries < MAX_TRIES) {
      if (x(ts) > XMAX) break;
      tries++;
      const xobs = x(ts), dts = rho * L;
      segs.push({ k: 'think', w0: tw, w1: tw + L, s0: ts, s1: ts + dts, xobs, paused: rho === 0 });
      tw += L; ts += dts;
      if (x(ts) > XMAX) break;
      const aim = xobs + V * ACT, dtw = rho === 0 ? ACT : ACT / rho;
      const seg = { k: 'act', w0: tw, w1: tw + dtw, s0: ts, s1: ts + ACT, xobs, aim };
      segs.push(seg);
      tw += dtw; ts += ACT;
      seg.err = Math.abs(x(ts) - aim);
      if (seg.err <= TOL && aim <= XMAX) { outcome = 'ok'; break; }
    }
    return { segs, outcome, tw, ts, tries };
  }

  /* ---------- DOM ---------- */
  const lanesEl = document.getElementById('lanes');
  const lat = document.getElementById('lat'), latVal = document.getElementById('lat-val');
  const axisMax = document.getElementById('axis-max');
  const lanes = MODES.map(m => {
    const el = document.createElement('div'); el.className = 'lane';
    el.innerHTML = `<div class="lane-head"><div class="m">${m.name}</div><div class="r">${m.sub}</div></div>
      <canvas class="scene"></canvas><canvas class="time"></canvas>
      <div class="lane-out"><span class="badge">ready</span><div class="ro"></div></div>`;
    lanesEl.appendChild(el);
    const [scene, time] = el.querySelectorAll('canvas');
    return { m, el, scene, time, sctx: scene.getContext('2d'), tctx: time.getContext('2d'), badge: el.querySelector('.badge'), ro: el.querySelector('.ro'), plan: null, lastBadge: '' };
  });
  const DPR = Math.min(2, window.devicePixelRatio || 1);
  function fit(cv) {
    const w = Math.round(cv.clientWidth * DPR), h = Math.round(cv.clientHeight * DPR);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  }

  /* ---------- run state ---------- */
  let L = parseFloat(lat.value), start = 0, raf = 0, visible = false, tmax = 10;
  function plan() {
    for (const ln of lanes) ln.plan = schedule(L, ln.m.rho);
    tmax = Math.max(8, Math.ceil(Math.max(...lanes.map(l => l.plan.tw)) + 0.5));
    axisMax.textContent = tmax + ' s';
  }
  function restart() { if (start) tauOff = 0; plan(); start = performance.now(); if (!raf && visible) raf = requestAnimationFrame(frame); }

  function stateAt(p, tau) {
    // returns sim time, gripper pose, ghost and aim for wall time tau
    const segs = p.segs; let ts = 0, grip = { x: 1.15, y: 0, open: 1 }, ghost = null, aim = null, seg = null, held = false;
    let lastAim = null;
    for (const s of segs) {
      if (tau >= s.w1) { ts = s.s1; if (s.k === 'act') lastAim = s.aim; continue; }
      if (tau >= s.w0) seg = s;
      break;
    }
    if (lastAim !== null) grip.x = lastAim;
    if (seg) {
      const f = (tau - seg.w0) / (seg.w1 - seg.w0);
      ts = seg.s0 + (seg.s1 - seg.s0) * f;
      if (seg.k === 'think') { ghost = seg.xobs; grip.y = 0; }
      else {
        aim = seg.aim; ghost = seg.xobs;
        const from = grip.x;
        if (f < .6) { const e = R.smooth(f / .6); grip.x = from + (seg.aim - from) * e; grip.y = 0; }
        else { grip.x = seg.aim; grip.y = R.smooth((f - .6) / .3); }
        grip.open = f > .85 ? 1 - R.smooth((f - .85) / .15) : 1;
      }
    } else if (tau >= p.tw) {
      ts = p.ts;
      if (p.outcome === 'ok') { held = true; grip.open = 0; const last = segs[segs.length - 1]; grip.x = last.aim; grip.y = 1 - R.smooth((tau - p.tw) / .6); }
      else { grip.y = 0; }
    }
    return { ts, grip, ghost, aim, seg, held };
  }

  function drawScene(ln, st) {
    const cv = ln.scene, ctx = ln.sctx; fit(cv);
    const w = cv.width, h = cv.height, k = DPR;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, w, h);
    const X = x => (x - XMIN_VIEW) / (XMAX_VIEW - XMIN_VIEW) * w;
    const beltY = h * .72;
    // reach window
    ctx.fillStyle = window.RondoTheme.c('ok', .06); ctx.fillRect(X(X0), 0, X(XMAX) - X(X0), beltY);
    ctx.strokeStyle = window.RondoTheme.c('ok', .35); ctx.lineWidth = k; ctx.setLineDash([3 * k, 3 * k]);
    ctx.beginPath(); ctx.moveTo(X(X0), 0); ctx.lineTo(X(X0), beltY); ctx.moveTo(X(XMAX), 0); ctx.lineTo(X(XMAX), beltY); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = window.RondoTheme.c('ok', .6); ctx.font = `500 ${9 * k}px "JetBrains Mono", monospace`; ctx.textAlign = 'left';
    ctx.fillText('reach', X(X0) + 4 * k, 11 * k);
    // belt
    ctx.strokeStyle = COL.dim; ctx.lineWidth = k;
    ctx.beginPath(); ctx.moveTo(0, beltY); ctx.lineTo(w, beltY); ctx.moveTo(0, beltY + 6 * k); ctx.lineTo(w, beltY + 6 * k); ctx.stroke();
    ctx.strokeStyle = COL.faint; ctx.beginPath();
    const off = ((V * st.ts) / (XMAX_VIEW - XMIN_VIEW) * w) % (10 * k);
    for (let x = off; x < w; x += 10 * k) { ctx.moveTo(x, beltY + 1.5 * k); ctx.lineTo(x - 3 * k, beltY + 4.5 * k); }
    ctx.stroke();
    const pw = 0.14 / (XMAX_VIEW - XMIN_VIEW) * w, ph = 12 * k;
    // ghost (stale observation)
    if (st.ghost !== null) {
      ctx.setLineDash([2.5 * k, 2.5 * k]); ctx.strokeStyle = window.RondoTheme.c('ink', .45); ctx.lineWidth = k;
      ctx.strokeRect(X(st.ghost) - pw / 2, beltY - ph, pw, ph); ctx.setLineDash([]);
    }
    // aim
    if (st.aim !== null) {
      ctx.strokeStyle = window.RondoTheme.c('miss', .7); ctx.setLineDash([2 * k, 3 * k]);
      ctx.beginPath(); ctx.moveTo(X(st.aim), 0); ctx.lineTo(X(st.aim), beltY); ctx.stroke(); ctx.setLineDash([]);
    }
    // gripper
    const gx = X(st.grip.x), gy = 6 * k + st.grip.y * (beltY - ph - 16 * k);
    const fx = (3 + 6 * st.grip.open) * k * 1.4;
    ctx.strokeStyle = COL.ink; ctx.lineWidth = 1.4 * k;
    ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, gy);
    ctx.moveTo(gx - fx, gy); ctx.lineTo(gx + fx, gy);
    ctx.moveTo(gx - fx, gy); ctx.lineTo(gx - fx, gy + 10 * k);
    ctx.moveTo(gx + fx, gy); ctx.lineTo(gx + fx, gy + 10 * k); ctx.stroke();
    // parcel
    let px = X(X0 + V * st.ts), py = beltY;
    if (st.held) { px = gx; py = gy + 10 * k + ph * .55; }
    ctx.fillStyle = window.RondoTheme.c('tile'); ctx.fillRect(px - pw / 2, py - ph, pw, ph);
    ctx.strokeStyle = COL.amber; ctx.lineWidth = 1.2 * k; ctx.strokeRect(px - pw / 2, py - ph, pw, ph);
  }

  function drawTime(ln, tau) {
    const cv = ln.time, ctx = ln.tctx; fit(cv);
    const w = cv.width, h = cv.height, k = DPR;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, w, h);
    const T = t => t / tmax * w;
    const y = h * .3, bh = h * .36;
    // grid
    ctx.strokeStyle = window.RondoTheme.c('ink', .07); ctx.lineWidth = k; ctx.beginPath();
    for (let s = 0; s <= tmax; s++) { ctx.moveTo(T(s), y - 4 * k); ctx.lineTo(T(s), y + bh + 4 * k); }
    ctx.stroke();
    ctx.font = `500 ${9 * k}px "JetBrains Mono", monospace`; ctx.textAlign = 'center';
    for (const s of ln.plan.segs) {
      if (s.w0 > tau) break;
      const x0 = T(s.w0), x1 = T(Math.min(s.w1, tau));
      if (s.k === 'think') {
        if (s.paused) {
          ctx.save(); ctx.beginPath(); ctx.rect(x0, y, x1 - x0, bh); ctx.clip();
          ctx.strokeStyle = window.RondoTheme.c('time', .55); ctx.lineWidth = 1.2 * k; ctx.beginPath();
          for (let x = x0 - bh; x < x1 + bh; x += 5 * k) { ctx.moveTo(x, y + bh); ctx.lineTo(x + bh, y); }
          ctx.stroke(); ctx.restore();
          ctx.strokeStyle = window.RondoTheme.c('time', .7); ctx.lineWidth = k; ctx.strokeRect(x0 + .5, y + .5, x1 - x0 - 1, bh - 1);
        } else { ctx.fillStyle = COL.amber; ctx.fillRect(x0, y, x1 - x0, bh); }
      } else {
        ctx.fillStyle = COL.ink; ctx.fillRect(x0, y, x1 - x0, bh);
      }
      // label: simulation time consumed by the reasoning segment
      if (s.k === 'think' && tau >= s.w1 && T(s.w1) - T(s.w0) > 54 * k) {
        ctx.fillStyle = s.paused ? COL.amber : window.RondoTheme.c('night');
        ctx.fillText(s.paused ? 'sim +0.00 s' : `sim +${(s.s1 - s.s0).toFixed(2)} s`, (x0 + T(s.w1)) / 2, y + bh / 2 + 3.5 * k);
      }
      if (s.k === 'act' && tau >= s.w1) {
        const ok = s.err <= TOL;
        ctx.fillStyle = ok ? COL.teal : COL.coral;
        ctx.fillText(ok ? '✓' : '✕', T(s.w1) + 7 * k, y + bh / 2 + 3.5 * k);
      }
    }
    // playhead
    if (tau < ln.plan.tw) { ctx.fillStyle = window.RondoTheme.c('ink', .9); ctx.fillRect(T(tau) - k / 2, y - 6 * k, k, bh + 12 * k); }
  }

  // debug: ?tau=9 starts the first run 9 s in (screenshots)
  let tauOff = parseFloat(new URLSearchParams(location.search).get('tau') || '0');
  function frame(now) {
    raf = 0;
    const tau = (now - start) / 1000 + tauOff;
    let allDone = true;
    for (const ln of lanes) {
      const p = ln.plan, st = stateAt(p, tau);
      drawScene(ln, st); drawTime(ln, tau);
      const done = tau >= p.tw;
      if (!done) allDone = false;
      const b = done ? (p.outcome === 'ok' ? 'ok' : 'bad') : 'run';
      if (b !== ln.lastBadge) {
        ln.badge.className = 'badge ' + b;
        ln.badge.textContent = b === 'ok' ? 'caught' : b === 'bad' ? 'missed' : 'running';
        ln.el.classList.toggle('is-ok', b === 'ok'); ln.el.classList.toggle('is-bad', b === 'bad');
        ln.lastBadge = b;
      }
      const tw = Math.min(tau, p.tw);
      ln.ro.innerHTML = `t<sub>wall</sub> ${tw.toFixed(1)} s<br>t<sub>sim</sub> ${st.ts.toFixed(2)} s<br>attempts ${Math.max(1, p.segs.filter(s => s.k === 'think' && s.w0 <= tau).length)}`;
    }
    if (allDone && tau > Math.max(...lanes.map(l => l.plan.tw)) + 3) { restart(); return; }
    if (visible) raf = requestAnimationFrame(frame);
  }

  lat.addEventListener('input', () => { L = parseFloat(lat.value); latVal.textContent = L.toFixed(1); restart(); });
  document.getElementById('run').addEventListener('click', restart);
  const io = new IntersectionObserver(es => {
    for (const e of es) {
      const was = visible; visible = e.isIntersecting;
      if (visible && !was) { if (!start) restart(); else if (!raf) raf = requestAnimationFrame(frame); }
    }
  }, { threshold: 0.15 });
  io.observe(document.getElementById('timing-demo'));
  plan();
  latVal.textContent = L.toFixed(1);
})();
