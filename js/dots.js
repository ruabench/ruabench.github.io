/* Rondo preview — dot-matrix layer.
   Two looks share one square-dot grid and one 30 fps loop:
   · Field  — "bit" noise: every dot re-rolls on/off on its own period, gated by a slowly drifting
              density field, so clouds of flicker wander across the grid.
   · Flow   — flow matching: each dot of a glyph starts at a Gaussian sample x0 and travels the straight
              path x_t = (1 − t)·x0 + t·x1 to its grid cell x1. t follows the scroll position, so scrolling
              down denoises the glyph and scrolling back dissolves it into noise again.
   Usage: <div data-dots="field" data-dots-k=".5"> or <figure data-glyph="clock">; bars: .bar[data-dots]. */
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DPR = Math.min(2, window.devicePixelRatio || 1);
  const CREAM = window.RondoTheme.c('ink'), AMBER = window.RondoTheme.c('time');
  // debug: ?flowt=0.5 pins every flow panel at that t (screenshots)
  const FORCE_T = parseFloat(new URLSearchParams(location.search).get('flowt') ?? '-1');

  /* ---------- hashing + noise ---------- */
  const hash = (a, b, c) => {
    let h = Math.imul(a | 0, 668265261) ^ Math.imul(b | 0, 374761393) ^ Math.imul(c | 0, 2654435761);
    h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const easeOut = x => 1 - (1 - x) ** 3;
  const easeInOut = x => x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
  function vnoise(x, y, s) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
    const top = a + (b - a) * u; return top + (c + (d - c) * u - top) * v;
  }
  // density field in [0,1]: two octaves drifting left plus a third sliding diagonally
  function density(c, r, t, s) {
    const x = c - 2 * t;
    const a = vnoise(x / 11, r / 11, s) * .62 + vnoise(x / 5, r / 5, s + 1) * .38;
    const o = vnoise(x / 7 + t * .6, r / 7 - t * .8, s + 2);
    return clamp((a * .62 + o * .38 - .5) * 2.2 + .5, 0, 1);
  }
  // 0 = off, 1 = dim, 2 = bright, 3 = bright amber
  function bit(c, r, t, s, period, phase) {
    const step = Math.floor(t / period + phase), f = density(c, r, t, s);
    if (hash(c * 131 + step, r, s + 23) >= .035 + .82 * sstep(.38, .9, f)) return 0;
    if (f > .8 && hash(c * 131 + step, r, s + 29) < .28) return hash(c, r + step, s + 31) < .22 ? 3 : 2;
    return 1;
  }
  // pop-in when a cell is first revealed: overshoot, then settle to its level
  function pop(level, revealAt, t) {
    const r = t - revealAt; if (r <= 0 || level <= 0) return 0;
    const peak = Math.min(1, level + .45);
    if (r < .05) return r / .05 * peak;
    const a = (r - .05) / .33; return a >= 1 ? level : peak + (level - peak) * easeOut(a);
  }

  /* ---------- grid shared by both looks ---------- */
  function makeGrid(w, h, pitch, origin, seed) {
    const cols = Math.floor(w / pitch) + 1, rows = Math.floor(h / pitch) + 1, n = cols * rows;
    const g = { w, h, pitch, dot: Math.max(2, Math.round(pitch * .62)), cols, rows, n,
      period: new Float32Array(n), phase: new Float32Array(n), reveal: new Float32Array(n), state: new Uint8Array(n) };
    const ox = origin === 'left' ? 0 : origin === 'center' ? w / 2 : w, oy = origin === 'center' ? h / 2 : h, diag = Math.hypot(w, h);
    for (let r = 0, i = 0; r < rows; r++) for (let c = 0; c < cols; c++, i++) {
      g.period[i] = 1.2 + 2 * hash(c, r, seed + 17); g.phase[i] = hash(c, r, seed + 19);
      g.reveal[i] = .72 * clamp(Math.hypot(ox - c * pitch, oy - r * pitch) / diag, 0, 1) + .1 * hash(c, r, seed + 13);
    }
    return g;
  }
  const off = (g, c) => (g.pitch - g.dot) / 2 + c * g.pitch;

  function drawField(ctx, g, t, k, seed, revealT, skip) {
    const LV = [0, .22 * k, .47 * k, .62 * k];
    for (let i = 0; i < g.n; i++) g.state[i] = skip && skip[i] ? 0 : bit(i % g.cols, (i / g.cols) | 0, t, seed, g.period[i], g.phase[i]);
    for (const [lvl, col] of [[1, CREAM], [2, CREAM], [3, AMBER]]) {
      ctx.fillStyle = col;
      for (let i = 0; i < g.n; i++) {
        if (g.state[i] !== lvl) continue;
        const a = revealT == null ? LV[lvl] : pop(LV[lvl], g.reveal[i], revealT);
        if (a <= 0) continue;
        ctx.globalAlpha = a; ctx.fillRect(off(g, i % g.cols), off(g, (i / g.cols) | 0), g.dot, g.dot);
      }
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- glyphs (drawn at grid resolution; green = ink, red = amber accent) ---------- */
  // Each glyph is a plain icon drawn in grid cells (1 unit = 1 dot). Green = cream ink, red = amber accent.
  const GLYPHS = {
    clock: { what: 'a stopwatch — time spent reasoning', draw(x, W, H) {
      const cx = W / 2, cy = H * .56, R = H * .38;
      x.strokeStyle = '#0f0'; x.fillStyle = '#0f0'; x.lineCap = 'round';
      x.lineWidth = 2.2; x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2); x.stroke();          // case
      x.fillRect(cx - 1.5, cy - R - 3.5, 3, 3); x.fillRect(cx - 4, cy - R - 5.5, 8, 2.4);        // crown
      x.save(); x.translate(cx, cy); x.rotate(Math.PI / 4); x.fillRect(-1.5, -R - 3.5, 3, 3); x.restore();  // side button
      for (let k = 0; k < 12; k += 3) {                                                         // quarter ticks
        const a = k / 12 * Math.PI * 2, r0 = k % 3 ? R - 3 : R - 4.8;
        x.lineWidth = k % 3 ? 1 : 1.6; x.beginPath();
        x.moveTo(cx + Math.sin(a) * r0, cy - Math.cos(a) * r0); x.lineTo(cx + Math.sin(a) * (R - 1.6), cy - Math.cos(a) * (R - 1.6)); x.stroke();
      }
      x.fillRect(cx - 1.5, cy - 1.5, 3, 3);                                                      // pivot
    }, live(x, W, H, t) {                                                                         // keeps running: hand + elapsed ring
      const cx = W / 2, cy = H * .56, R = H * .38, f = (t / 6) % 1, end = -Math.PI / 2 + Math.PI * 2 * f;
      x.lineCap = 'round';
      if (f > .01) { x.strokeStyle = '#f00'; x.lineWidth = 2; x.beginPath(); x.arc(cx, cy, R * .74, -Math.PI / 2, end); x.stroke(); }
      x.strokeStyle = '#0f0'; x.lineWidth = 1.8; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(end) * R * .56, cy + Math.sin(end) * R * .56); x.stroke();
      x.fillStyle = '#0f0'; x.beginPath(); x.arc(cx, cy, 1.8, 0, Math.PI * 2); x.fill();
    } },
    arm: { what: 'a robot arm over a moving conveyor — the parcel has already left', draw(x, W, H) {
      x.strokeStyle = '#0f0'; x.fillStyle = '#0f0'; x.lineCap = 'round'; x.lineJoin = 'round';
      const belt = H * .8;
      x.fillRect(W * .3, belt, W * .7, 2.2);                                                    // conveyor belt
      x.fillRect(W * .36, belt, 1.6, H - belt); x.fillRect(W * .94, belt, 1.6, H - belt);       // its legs
      x.fillRect(W * .02, H - 2.2, W * .24, 2.2);                                               // floor plate
      x.fillRect(W * .1, H * .6, W * .08, H * .4);                                              // pedestal
      const S = [W * .14, H * .58], E = [W * .2, H * .12], Wr = [W * .56, H * .16];
      x.lineWidth = 2.2; x.beginPath(); x.moveTo(...S); x.lineTo(...E); x.lineTo(...Wr); x.stroke();   // upper arm + forearm
      for (const [px, py, r] of [[...S, 2.8], [...E, 2.4], [...Wr, 1.9]]) { x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill(); }
      const gx = Wr[0], gy = H * .44, gw = W * .065;                                            // open two-finger gripper
      x.lineWidth = 1.6; x.beginPath(); x.moveTo(gx, Wr[1]); x.lineTo(gx, gy);
      x.moveTo(gx - gw, gy); x.lineTo(gx + gw, gy); x.moveTo(gx - gw, gy); x.lineTo(gx - gw, H * .58); x.moveTo(gx + gw, gy); x.lineTo(gx + gw, H * .58); x.stroke();
      x.fillStyle = '#f00'; x.fillRect(W * .78, belt - H * .16, W * .16, H * .16);              // parcel, already downstream
      x.strokeStyle = '#f00'; x.lineWidth = 1.4; x.beginPath();                                 // its motion
      x.moveTo(W * .62, belt - H * .08); x.lineTo(W * .74, belt - H * .08);
      x.moveTo(W * .7, belt - H * .13); x.lineTo(W * .74, belt - H * .08); x.lineTo(W * .7, belt - H * .03); x.stroke();
    } },
    graph: { what: 'two base tasks chained into one held-out task', draw(x, W, H) {
      x.strokeStyle = '#0f0'; x.fillStyle = '#0f0'; x.lineCap = 'round'; x.lineJoin = 'round';
      const box = (x0, y0, w, h) => { x.beginPath(); x.roundRect(x0, y0, w, h, 2.5); x.stroke(); };
      x.lineWidth = 1.6; box(W * .02, H * .1, W * .28, H * .26); box(W * .02, H * .64, W * .28, H * .26);
      x.fillRect(W * .07, H * .2, W * .18, H * .06); x.fillRect(W * .07, H * .74, W * .18, H * .06);   // "A" and "B" bars
      x.lineWidth = 1.4; x.beginPath();
      x.moveTo(W * .3, H * .23); x.bezierCurveTo(W * .45, H * .23, W * .45, H * .42, W * .56, H * .42);
      x.moveTo(W * .3, H * .77); x.bezierCurveTo(W * .45, H * .77, W * .45, H * .58, W * .56, H * .58); x.stroke();
      x.beginPath(); x.moveTo(W * .53, H * .38); x.lineTo(W * .57, H * .42); x.lineTo(W * .53, H * .46);   // arrowheads
      x.moveTo(W * .53, H * .54); x.lineTo(W * .57, H * .58); x.lineTo(W * .53, H * .62); x.stroke();
      x.strokeStyle = '#f00'; x.fillStyle = '#f00'; x.lineWidth = 1.8; box(W * .6, H * .16, W * .38, H * .68);  // held-out task
      x.fillRect(W * .66, H * .3, W * .26, H * .08); x.fillRect(W * .66, H * .62, W * .26, H * .08);  // stage 1, stage 2
      x.lineWidth = 1.4; x.beginPath(); x.moveTo(W * .79, H * .4); x.lineTo(W * .79, H * .58);        // state carried over
      x.moveTo(W * .76, H * .54); x.lineTo(W * .79, H * .58); x.lineTo(W * .82, H * .54); x.stroke();
    } },
    bars: { what: 'a bar chart — scores still being measured', draw(x, W, H) {
      x.strokeStyle = '#0f0'; x.lineWidth = 1.5; x.lineCap = 'round';
      x.beginPath(); x.moveTo(W * .1, H * .04); x.lineTo(W * .1, H * .92); x.lineTo(W * .98, H * .92); x.stroke();
      x.beginPath(); x.moveTo(W * .07, H * .09); x.lineTo(W * .1, H * .04); x.lineTo(W * .13, H * .09); x.stroke();
      [.46, .7, .3, .56].forEach((h, k) => { x.fillStyle = k === 1 ? '#f00' : '#0f0'; x.fillRect(W * (.18 + k * .2), H * (.92 - h), W * .12, H * h); });
    } },
  };
  const liveCv = document.createElement('canvas'), liveX = liveCv.getContext('2d', { willReadFrequently: true });
  function glyphTargets(name, g, t) {
    if (g.cols < 16 || g.rows < 12) return [];          // hidden or tiny: nothing to draw
    const live = t != null;
    const c = live ? liveCv : document.createElement('canvas');
    if (c.width !== g.cols || c.height !== g.rows) { c.width = g.cols; c.height = g.rows; }
    const x = live ? liveX : c.getContext('2d', { willReadFrequently: true });
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, g.cols, g.rows);
    const pad = Math.round(Math.min(g.cols, g.rows) * .1), W = g.cols - 2 * pad, H = g.rows - 2 * pad;
    x.translate(pad, pad);
    if (live) GLYPHS[name].live(x, W, H, t); else GLYPHS[name].draw(x, W, H);
    const px = x.getImageData(0, 0, g.cols, g.rows).data, out = [];
    for (let r = 0; r < g.rows; r++) for (let col = 0; col < g.cols; col++) {
      const p = (r * g.cols + col) * 4;
      if (px[p] > 128) out.push([col, r, 1]); else if (px[p + 1] > 128) out.push([col, r, 0]);
    }
    return out;
  }

  /* ---------- instances ---------- */
  const items = [];
  function sizeCanvas(cv) {
    const r = cv.getBoundingClientRect();
    cv.width = Math.max(1, Math.round(r.width * DPR)); cv.height = Math.max(1, Math.round(r.height * DPR));
    const ctx = cv.getContext('2d'); ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    return { ctx, w: r.width, h: r.height };
  }

  function Field(host, opts) {
    const cv = document.createElement('canvas'); cv.className = 'dots-canvas'; cv.setAttribute('aria-hidden', 'true');
    host.prepend(cv);
    const it = { host, cv, seed: opts.seed, k: opts.k, pitch: opts.pitch, origin: opts.origin, revealStart: null, on: false };
    it.resize = () => { Object.assign(it, sizeCanvas(cv)); it.g = makeGrid(it.w, it.h, it.pitch, it.origin, it.seed); };
    it.draw = (t) => {
      if (it.revealStart == null) it.revealStart = t;
      const rt = t - it.revealStart;
      it.ctx.clearRect(0, 0, it.w, it.h);
      drawField(it.ctx, it.g, t, it.k, it.seed, rt < 1.3 ? rt : null);
    };
    return it;
  }

  // Flow look: thin glowing particles (several per glyph cell) leave a Gaussian cloud along straight
  // paths, each tinted by where its noise came from; as they land, the cell lights up as a square dot.
  const TINTS = [AMBER, window.RondoTheme.c('miss'), window.RondoTheme.c('info'), CREAM];
  function Flow(fig, name, seed) {
    const mk = () => { const c = document.createElement('canvas'); c.className = 'dots-canvas'; return c; };
    const cv = mk(), front = mk();
    const screen = fig.querySelector('.glyph-screen');
    screen.append(cv, front);
    const tLabel = fig.querySelector('.g-t'), stLabel = fig.querySelector('.g-state');
    const it = { host: fig, cv, seed, on: false, tCur: 0, lastLabel: '' };
    it.resize = () => {
      Object.assign(it, sizeCanvas(cv)); it.fctx = sizeCanvas(front).ctx;
      const pitch = clamp(Math.round(it.w / 62), 5, 8);
      it.g = makeGrid(it.w, it.h, pitch, 'center', seed);
      const g = it.g, tg = glyphTargets(name, g), sig = Math.min(it.w, it.h) * .3, cx = it.w / 2, cy = it.h / 2;
      it.skip = new Uint8Array(g.n);
      it.cells = tg.map(([c, r, acc], i) => { it.skip[r * g.cols + c] = 1;
        return { x: off(g, c), y: off(g, r), acc, d: hash(i, seed, 7), per: 1.6 + 2 * hash(i, seed, 9), ph: hash(i, seed, 11) }; });
      const M = tg.length > 1100 ? 2 : 3;
      it.buckets = TINTS.map(() => []);
      it.cells.forEach((cell, i) => {
        for (let m = 0; m < M; m++) {
          const k = i * M + m, u1 = Math.max(1e-6, hash(k, seed, 3)), u2 = hash(k, seed, 5), rad = Math.sqrt(-2 * Math.log(u1));
          const x0 = cx + rad * Math.cos(2 * Math.PI * u2) * sig, y0 = cy + rad * Math.sin(2 * Math.PI * u2) * sig;
          const ang = Math.atan2(y0 - cy, x0 - cx) + seed % 7;            // colour = where the noise came from
          const b = Math.floor(((ang / (2 * Math.PI)) % 1 + 1) % 1 * TINTS.length);
          it.buckets[b].push({ x0, y0, x1: cell.x + g.dot / 2 + (hash(k, seed, 13) - .5) * g.dot, y1: cell.y + g.dot / 2 + (hash(k, seed, 15) - .5) * g.dot,
            d: cell.d, x: x0, y: y0, s: 0, k });
        }
      });
    };
    it.target = () => {
      if (reduce) return 1;
      if (FORCE_T >= 0) return FORCE_T;
      const r = screen.getBoundingClientRect(), vh = innerHeight;
      return clamp((vh * .95 - r.top) / (vh * .6), 0, 1);
    };
    const prog = (T, d) => easeInOut(clamp((T - d * .3) / .7, 0, 1));
    it.draw = (t, dt) => {
      const goal = it.target();
      it.tCur += (goal - it.tCur) * (1 - Math.exp(-dt / .14));
      if (Math.abs(goal - it.tCur) < .001 || FORCE_T >= 0) it.tCur = goal;
      const T = it.tCur, { ctx, fctx, g } = it;
      ctx.clearRect(0, 0, it.w, it.h);
      drawField(ctx, g, t, .45 - .3 * sstep(.8, 1, T), it.seed, null, T > .9 ? it.skip : null);    // bit noise underneath, dimmed once formed
      // particles: each draws the hairline it has travelled from x0 (the bundle of straight paths),
      // plus a bright head. The bundle fades out as the dots land.
      fctx.clearRect(0, 0, it.w, it.h);
      fctx.globalCompositeOperation = 'lighter'; fctx.lineWidth = .8;
      it.buckets.forEach((list, bi) => {
        fctx.strokeStyle = TINTS[bi]; fctx.fillStyle = TINTS[bi];
        for (const p of list) {
          const s = prog(T, p.d), wob = Math.sin(Math.PI * s) * g.pitch * 1.2;
          p.s = s;
          p.x = p.x0 + (p.x1 - p.x0) * s + (vnoise(p.k * .31, t * .8, 41) - .5) * wob;
          p.y = p.y0 + (p.y1 - p.y0) * s + (vnoise(p.k * .31, t * .8 + 9, 43) - .5) * wob;
        }
        const lineA = .13 * (1 - sstep(.55, .95, T)) * sstep(.0, .08, T);
        if (lineA > .002) {
          fctx.globalAlpha = lineA; fctx.beginPath();
          for (const p of list) if (p.s > .01 && p.s < .97) { fctx.moveTo(p.x0, p.y0); fctx.lineTo(p.x, p.y); }
          fctx.stroke();
        }
        fctx.globalAlpha = .75;
        for (const p of list) if (p.s < .97) fctx.fillRect(p.x - .7, p.y - .7, 1.4, 1.4);
      });
      fctx.globalCompositeOperation = 'source-over';
      // landed cells condense into square dots (and then keep blinking like bits)
      for (const acc of [0, 1]) {
        fctx.fillStyle = acc ? AMBER : CREAM;
        for (const [k, c] of it.cells.entries()) {
          if (c.acc !== acc) continue;
          const land = sstep(.86, 1, prog(T, c.d)); if (land <= 0) continue;
          const step = Math.floor(t / c.per + c.ph);
          fctx.globalAlpha = land * (hash(k, step, seed + 3) < .12 ? .45 : .95);
          fctx.fillRect(c.x, c.y, g.dot, g.dot);
        }
      }
      // live part of the glyph (stopwatch hand + ring) keeps moving once the glyph has formed
      const liveA = GLYPHS[name].live ? sstep(.86, 1, T) : 0;
      if (liveA > 0) {
        for (const [c, r, acc] of glyphTargets(name, g, t)) {
          if (it.skip[r * g.cols + c] && !acc) continue;
          fctx.fillStyle = acc ? AMBER : CREAM; fctx.globalAlpha = liveA * .95;
          fctx.fillRect(off(g, c), off(g, r), g.dot, g.dot);
        }
      }
      fctx.globalAlpha = 1;
      const label = T.toFixed(2);
      if (label !== it.lastLabel) {
        it.lastLabel = label;
        if (tLabel) tLabel.textContent = `t = ${label}`;
        if (stLabel) stLabel.textContent = T < .02 ? 'x₀ ~ 𝒩(0, I)' : T > .98 ? 'x₁ · sample' : 'integrating';
      }
    };
    return it;
  }

  /* ---------- build ---------- */
  let seedN = 1;
  document.querySelectorAll('[data-dots]').forEach(el => {
    items.push(Field(el, { seed: 2839 + 97 * seedN++, k: parseFloat(el.dataset.dotsK || '1'),
      pitch: parseFloat(el.dataset.dotsPitch || '10'), origin: el.dataset.dotsOrigin || 'right' }));
  });
  document.querySelectorAll('[data-glyph]').forEach(host => {
    const fig = document.createElement('figure'); fig.className = 'glyph'; fig.setAttribute('aria-hidden', 'true');
    const what = GLYPHS[host.dataset.glyph]?.what || '';
    fig.innerHTML = '<div class="glyph-screen"></div><figcaption><div class="g-row"><span class="g-t">t = 0.00</span><span class="g-eq">x<sub>t</sub> = (1−t)·x<sub>0</sub> + t·x<sub>1</sub></span><span class="g-state"></span></div>'
      + `<div class="g-what"><span>x<sub>1</sub></span>${what}</div></figcaption>`;
    host.appendChild(fig);
    items.push(Flow(fig, host.dataset.glyph, 4000 + 131 * seedN++));
  });
  if (!items.length) return;

  let raf = 0, last = -1e9, prev = 0;
  const io = new IntersectionObserver(es => {
    for (const e of es) { const it = items.find(i => i.cv === e.target); if (it) it.on = e.isIntersecting; }
    kick();
  }, { rootMargin: '80px 0px' });
  const ro = new ResizeObserver(es => { for (const e of es) { const it = items.find(i => i.cv === e.target); if (it) { it.resize(); if (reduce) it.draw(2, 1); } } });
  for (const it of items) { it.resize(); io.observe(it.cv); ro.observe(it.cv); }

  function frame(now) {
    raf = 0;
    const live = items.filter(i => i.on);
    if (!live.length) return;
    if (now - last >= 1000 / 30 - 1) {
      const dt = prev ? Math.min(.1, (now - prev) / 1000) : 0; prev = now; last = now;
      const t = now / 1000;
      for (const it of live) it.draw(t, dt);
    }
    if (!reduce) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf) { prev = 0; raf = requestAnimationFrame(frame); } }
  if (reduce) { items.forEach(i => { i.on = true; }); requestAnimationFrame(t => items.forEach(i => i.draw(2, 1))); }
  window.RondoDots = { hash, density };
})();
