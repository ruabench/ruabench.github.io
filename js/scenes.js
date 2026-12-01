/* Rondo preview — procedural line-art "simulation" loops.
   They stand in for real rollout videos until those exist. Every scene is drawn in a 320×180
   virtual space; `lw` is the base line width in virtual units so the same scene stays thin
   whether it is drawn into a 400px tile or a 1920px hero canvas. */
(() => {
  'use strict';
  const T = window.RondoTheme.c;
  const COL = {
    ink: T('ink'), dim: T('ink', .45), faint: T('ink', .14), ghost: T('ink', .07),
    amber: T('time'), teal: T('ok'), coral: T('miss'), violet: T('alt'), blue: T('info'),
  };
  const TAU = Math.PI * 2;
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const mod = (a, b) => ((a % b) + b) % b;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };

  function begin(ctx, w, h) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const k = Math.min(w / 320, h / 180);
    ctx.setTransform(k, 0, 0, k, (w - 320 * k) / 2, (h - 180 * k) / 2);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  }
  function floor(ctx, lw, t, accent) {
    // background glow
    const g = ctx.createRadialGradient(160, 70, 10, 160, 90, 220);
    g.addColorStop(0, 'rgba(255,255,255,.045)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(-40, -40, 400, 260);
    ctx.strokeStyle = COL.ghost; ctx.lineWidth = lw;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) { const y = 140 + i * i * 1.6 + i * 3; ctx.moveTo(-20, y); ctx.lineTo(340, y); }
    for (let i = -8; i <= 8; i++) { ctx.moveTo(160 + i * 9, 140); ctx.lineTo(160 + i * 60, 200); }
    ctx.stroke();
  }
  function line(ctx, pts, color, lw) {
    ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke();
  }
  function box(ctx, x, y, w, h, color, lw, fill) {
    if (fill) { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); }
    ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.strokeRect(x, y, w, h);
  }

  /* ---------- shared pieces ---------- */
  function belt(ctx, lw, t, speed, y = 118, x0 = 6, x1 = 314) {
    ctx.strokeStyle = COL.dim; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.moveTo(x0, y + 9); ctx.lineTo(x1, y + 9); ctx.stroke();
    // treads
    ctx.strokeStyle = COL.faint; ctx.beginPath();
    const off = mod(t * speed, 12);
    for (let x = x0 + off; x < x1; x += 12) { ctx.moveTo(x, y + 1.5); ctx.lineTo(x - 3, y + 7.5); }
    ctx.stroke();
    // rollers + legs
    ctx.strokeStyle = COL.dim; ctx.beginPath();
    for (let x = x0 + 12; x < x1; x += 50) {
      ctx.moveTo(x + 4.5, y + 4.5); ctx.arc(x, y + 4.5, 4.5, 0, TAU);
      const a = -t * speed / 4.5; ctx.moveTo(x, y + 4.5); ctx.lineTo(x + Math.cos(a) * 4.5, y + 4.5 + Math.sin(a) * 4.5);
      ctx.moveTo(x, y + 9); ctx.lineTo(x, 150);
    }
    ctx.stroke();
  }
  function parcel(ctx, x, y, w, h, lw, color) {
    box(ctx, x, y - h, w, h, color, lw, window.RondoTheme.c('tile', .92));
    ctx.strokeStyle = color; ctx.globalAlpha = .55; ctx.beginPath(); ctx.moveTo(x + w / 2, y - h); ctx.lineTo(x + w / 2, y); ctx.stroke(); ctx.globalAlpha = 1;
  }
  // 2-link arm, elbow up. Returns the end point.
  function arm(ctx, base, target, lw, open = 1, l1 = 64, l2 = 60, color = COL.ink) {
    const dx = target[0] - base[0], dy = target[1] - base[1];
    let d = Math.hypot(dx, dy); d = clamp(d, 8, l1 + l2 - .5);
    const a = Math.atan2(dy, dx);
    const phi = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
    const sgn = dx >= 0 ? -1 : 1;
    const e = [base[0] + l1 * Math.cos(a + sgn * phi), base[1] + l1 * Math.sin(a + sgn * phi)];
    const tip = [base[0] + d * Math.cos(a), base[1] + d * Math.sin(a)];
    if (base[1] < 40) {
      // ceiling mount: gantry rail + plate
      line(ctx, [[base[0] - 70, 3], [base[0] + 70, 3]], COL.faint, lw);
      box(ctx, base[0] - 12, 3, 24, base[1] - 3, COL.dim, lw, window.RondoTheme.c('tile', .9));
    } else {
      // floor pedestal
      box(ctx, base[0] - 11, base[1], 22, 150 - base[1] + 2, COL.dim, lw, window.RondoTheme.c('tile', .9));
    }
    ctx.lineWidth = lw * 3.2; ctx.strokeStyle = window.RondoTheme.c('tile', 1);
    ctx.beginPath(); ctx.moveTo(base[0], base[1]); ctx.lineTo(e[0], e[1]); ctx.lineTo(tip[0], tip[1]); ctx.stroke();
    line(ctx, [base, e, tip], color, lw * 1.4);
    ctx.fillStyle = window.RondoTheme.c('tile'); ctx.strokeStyle = color; ctx.lineWidth = lw;
    for (const p of [base, e]) { ctx.beginPath(); ctx.arc(p[0], p[1], 3.2, 0, TAU); ctx.fill(); ctx.stroke(); }
    // wrist + gripper (fingers hang down from tip)
    const fx = 4 + 10 * open;
    line(ctx, [[tip[0], tip[1]], [tip[0], tip[1] + 6]], color, lw * 1.4);
    line(ctx, [[tip[0] - fx, tip[1] + 6], [tip[0] + fx, tip[1] + 6]], color, lw * 1.2);
    line(ctx, [[tip[0] - fx, tip[1] + 6], [tip[0] - fx, tip[1] + 14]], color, lw * 1.2);
    line(ctx, [[tip[0] + fx, tip[1] + 6], [tip[0] + fx, tip[1] + 14]], color, lw * 1.2);
    return tip;
  }

  /* ---------- scene types ---------- */
  const scenes = {};

  scenes.conveyor = (ctx, t, lw, s, accent = COL.amber) => {
    floor(ctx, lw, t);
    const sp = 26;
    belt(ctx, lw, t, sp);
    // basket at the end
    line(ctx, [[262, 128], [268, 150], [306, 150], [312, 128]], COL.dim, lw);
    // parcels
    for (let i = 0; i < 4; i++) {
      const x = mod(t * sp + i * 92 + s * 41, 368) - 40;
      const w = 18 + hash(i + s) * 10, h = 12 + hash(i * 3 + s) * 6;
      parcel(ctx, x, 118, w, h, lw, i === 1 ? accent : COL.ink);
    }
    // arm tracking a point
    const tx = 150 + Math.sin(t * .9 + s) * 40, ty = 84 + Math.sin(t * 1.7 + s) * 8;
    arm(ctx, [150, 14], [tx, ty], lw, .6 + .4 * Math.sin(t * 1.3 + s), 52, 52);
  };

  scenes.titration = (ctx, t, lw, s, accent = COL.violet) => {
    floor(ctx, lw, t);
    const T = mod(t + s * 3, 14) / 14;           // 0..1 over the run
    // stand
    line(ctx, [[96, 150], [96, 14], [158, 14]], COL.dim, lw);
    line(ctx, [[78, 150], [124, 150]], COL.dim, lw);
    // burette
    box(ctx, 156, 10, 8, 72, COL.ink, lw);
    const lvl = 14 + T * 52;
    ctx.fillStyle = window.RondoTheme.c('ink', .12); ctx.fillRect(156, lvl, 8, 82 - lvl);
    line(ctx, [[160, 82], [160, 92]], COL.ink, lw);
    line(ctx, [[154, 86], [166, 86]], COL.amber, lw * 1.4); // stopcock
    for (let i = 1; i < 7; i++) line(ctx, [[156, 12 + i * 10], [159, 12 + i * 10]], COL.faint, lw * .8);
    // drops
    ctx.fillStyle = COL.ink;
    for (let i = 0; i < 3; i++) {
      const p = mod(t * 1.4 + i / 3 + s, 1);
      ctx.globalAlpha = 1 - p * .4; ctx.beginPath(); ctx.arc(160, 94 + p * 38, 1.4, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // flask
    const fl = [[152, 112], [152, 124], [126, 150], [194, 150], [168, 124], [168, 112]];
    const c = smooth((T - .55) / .3);
    ctx.fillStyle = `rgba(${Math.round(169 + 86 * c)},${Math.round(156 - 60 * c)},${Math.round(255 - 40 * c)},${.12 + .28 * c})`;
    ctx.beginPath(); ctx.moveTo(137, 139);
    for (let x = 137; x <= 183; x += 2) ctx.lineTo(x, 139 + Math.sin(x * .4 + t * 6) * .8);
    ctx.lineTo(194, 150); ctx.lineTo(126, 150); ctx.closePath(); ctx.fill();
    line(ctx, fl, COL.ink, lw);
    // stirrer
    const sx = 160 + Math.cos(t * 9) * 6;
    line(ctx, [[sx - 3, 147], [sx + 3, 147]], accent, lw * 1.5);
    // gauge readout bar
    box(ctx, 214, 40, 70, 8, COL.faint, lw);
    ctx.fillStyle = c > .9 ? COL.coral : accent; ctx.fillRect(215, 41, 68 * T, 6);
    line(ctx, [[214 + 70 * .8, 36], [214 + 70 * .8, 52]], COL.teal, lw);
  };

  scenes.rolling = (ctx, t, lw, s, accent = COL.blue) => {
    floor(ctx, lw, t);
    const A = [20, 66], B = [190, 128], C = [312, 128];
    line(ctx, [A, B, C], COL.dim, lw);
    line(ctx, [[A[0], A[1]], [A[0], 150]], COL.faint, lw);
    // basket + baffle
    line(ctx, [[262, 106], [266, 128], [298, 128], [302, 106]], COL.ink, lw);
    line(ctx, [[220, 96], [232, 70]], accent, lw * 1.4);
    const u = mod(t * .22 + s * .37, 1.15);
    const L1 = Math.hypot(B[0] - A[0], B[1] - A[1]), L2 = 80;
    let p, ang;
    const d = u * (L1 + L2);
    if (d < L1) { const f = d / L1; p = [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f - 6.5]; }
    else { const f = Math.min(1, (d - L1) / L2); p = [B[0] + f * 90, B[1] - 6.5 - Math.sin(f * Math.PI) * 26]; }
    ang = d / 6.5;
    // trail
    ctx.fillStyle = accent;
    for (let i = 1; i < 8; i++) {
      const dd = Math.max(0, d - i * 9); let q;
      if (dd < L1) { const f = dd / L1; q = [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f - 6.5]; }
      else { const f = Math.min(1, (dd - L1) / L2); q = [B[0] + f * 90, B[1] - 6.5 - Math.sin(f * Math.PI) * 26]; }
      ctx.globalAlpha = .28 * (1 - i / 8); ctx.beginPath(); ctx.arc(q[0], q[1], 1.6, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = window.RondoTheme.c('tile', .95); ctx.strokeStyle = COL.ink; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.arc(p[0], p[1], 6.5, 0, TAU); ctx.fill(); ctx.stroke();
    line(ctx, [[p[0], p[1]], [p[0] + Math.cos(ang) * 6.5, p[1] + Math.sin(ang) * 6.5]], accent, lw);
    arm(ctx, [110, 70], [236 + Math.sin(t + s) * 10, 98 + Math.cos(t * 1.3) * 6], lw, .8);
  };

  scenes.turntable = (ctx, t, lw, s, accent = COL.amber) => {
    floor(ctx, lw, t);
    const cx = 160, cy = 118, rx = 104, ry = 26;
    ctx.strokeStyle = COL.dim; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx, cy + 6, rx, ry, 0, 0, Math.PI); ctx.stroke();
    line(ctx, [[cx - rx, cy], [cx - rx, cy + 6]], COL.dim, lw); line(ctx, [[cx + rx, cy], [cx + rx, cy + 6]], COL.dim, lw);
    // spokes
    ctx.strokeStyle = COL.faint; ctx.beginPath();
    for (let k = 0; k < 6; k++) { const a = t * .5 + s + k * TAU / 6; ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * rx * .9, cy + Math.sin(a) * ry * .9); }
    ctx.stroke();
    const cups = [0, 1, 2].map(k => { const a = t * .5 + s + k * TAU / 3; return { k, x: cx + Math.cos(a) * rx * .66, y: cy + Math.sin(a) * ry * .66 }; })
      .sort((a, b) => a.y - b.y);
    const lift = smooth((Math.sin(t * .8 + s) - .4) / .5) * 26;
    for (const c of cups) {
      const sc = .8 + (c.y - (cy - ry)) / (2 * ry) * .35;
      const L = c.k === 0 ? lift : 0;
      if (c.k === 0 && L > 2) { ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(c.x, c.y - 4, 4 * sc, 0, TAU); ctx.fill(); }
      const w = 15 * sc, h = 22 * sc, y = c.y - L;
      ctx.fillStyle = window.RondoTheme.c('tile', .95);
      ctx.beginPath(); ctx.moveTo(c.x - w, y); ctx.lineTo(c.x - w * .7, y - h); ctx.lineTo(c.x + w * .7, y - h); ctx.lineTo(c.x + w, y); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = c.k === 0 ? accent : COL.ink; ctx.lineWidth = lw; ctx.stroke();
    }
  };

  scenes.sparks = (ctx, t, lw, s, accent = COL.amber) => {
    floor(ctx, lw, t);
    // jar
    ctx.strokeStyle = COL.ink; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.ellipse(160, 40, 38, 8, 0, 0, TAU); ctx.stroke();
    line(ctx, [[122, 40], [122, 144]], COL.ink, lw); line(ctx, [[198, 40], [198, 144]], COL.ink, lw);
    ctx.beginPath(); ctx.ellipse(160, 144, 38, 8, 0, 0, Math.PI); ctx.stroke();
    ctx.fillStyle = window.RondoTheme.c('info', .05); ctx.fillRect(122, 40, 76, 104);
    // coil of wire
    const pts = []; for (let i = 0; i <= 60; i++) { const y = 46 + i * 1.4; pts.push([160 + Math.sin(i * .9) * 7, y]); }
    line(ctx, pts, COL.dim, lw);
    const p = mod(t * .12 + s * .2, 1), idx = Math.floor(p * 60), o = pts[idx];
    line(ctx, pts.slice(0, idx + 1), window.RondoTheme.c('time', .35), lw);
    // glow
    const g = ctx.createRadialGradient(o[0], o[1], 0, o[0], o[1], 18);
    g.addColorStop(0, window.RondoTheme.c('time', .9)); g.addColorStop(.3, window.RondoTheme.c('time', .35)); g.addColorStop(1, window.RondoTheme.c('time', 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(o[0], o[1], 18, 0, TAU); ctx.fill();
    // sparks
    const N = 36, f = Math.floor(t * 30);
    for (let k = 0; k < N; k++) {
      const born = f - k, age = (t * 30 - born) / 30;
      const a = hash(born * 1.7 + s) * TAU, v = 20 + hash(born * 2.3) * 36;
      const x = o[0] + Math.cos(a) * v * age, y = o[1] + Math.sin(a) * v * age + 60 * age * age;
      const al = 1 - age / (N / 30);
      if (al <= 0) continue;
      ctx.strokeStyle = `rgba(255,${190 + Math.round(60 * al)},120,${al})`; ctx.lineWidth = lw;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - Math.cos(a) * 2.5, y - Math.sin(a) * 2.5 - 1); ctx.stroke();
    }
    line(ctx, [[100, 150], [220, 150]], COL.dim, lw);
  };

  scenes.filling = (ctx, t, lw, s, accent = COL.blue) => {
    floor(ctx, lw, t);
    // tap
    line(ctx, [[60, 20], [160, 20], [160, 34]], COL.ink, lw * 1.2);
    line(ctx, [[150, 34], [170, 34]], COL.ink, lw * 1.2);
    // rail
    line(ctx, [[30, 130], [290, 130]], COL.dim, lw);
    const T = mod(t * .7 + s, 9);
    const cx = 160 + Math.sin(t * .55 + s) * 60;
    const under = Math.abs(cx - 160) < 14;
    // stream
    ctx.strokeStyle = window.RondoTheme.c('info', .7); ctx.lineWidth = lw * 1.6;
    ctx.beginPath(); ctx.moveTo(160, 35);
    for (let y = 35; y < (under ? 100 : 128); y += 4) ctx.lineTo(160 + Math.sin(y * .5 + t * 14) * .5, y);
    ctx.stroke();
    if (!under) { ctx.fillStyle = accent; for (let i = 0; i < 5; i++) { const a = hash(Math.floor(t * 20) + i) * Math.PI; ctx.globalAlpha = .5; ctx.beginPath(); ctx.arc(160 + Math.cos(a) * 8, 127 - Math.sin(a) * 4, 1, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
    // cup
    const lvl = clamp(T / 9, 0, 1);
    ctx.fillStyle = window.RondoTheme.c('info', .25);
    ctx.beginPath(); ctx.moveTo(cx - 14 + 3 * (1 - lvl), 128 - 26 * lvl); ctx.lineTo(cx + 14 - 3 * (1 - lvl), 128 - 26 * lvl); ctx.lineTo(cx + 11, 128); ctx.lineTo(cx - 11, 128); ctx.closePath(); ctx.fill();
    line(ctx, [[cx - 15, 98], [cx - 11, 128], [cx + 11, 128], [cx + 15, 98]], COL.ink, lw);
    // target band on cup
    line(ctx, [[cx + 18, 104], [cx + 24, 104]], COL.teal, lw); line(ctx, [[cx + 18, 110], [cx + 24, 110]], COL.teal, lw);
    // cart
    box(ctx, cx - 22, 128, 44, 2, COL.dim, lw);
  };

  scenes.cabinet = (ctx, t, lw, s, accent = COL.teal) => {
    floor(ctx, lw, t);
    // cabinet body (slight 3/4 view)
    line(ctx, [[150, 40], [270, 40], [290, 30], [290, 140], [270, 150], [150, 150], [150, 40]], COL.ink, lw);
    line(ctx, [[270, 40], [270, 150]], COL.dim, lw);
    line(ctx, [[150, 40], [170, 30], [290, 30]], COL.dim, lw);
    const open = smooth((Math.sin(t * .7 + s) + .3) / 1.3);
    for (let i = 0; i < 3; i++) {
      const y = 48 + i * 34, out = i === 1 ? open * 46 : 0;
      box(ctx, 156 - out, y, 108, 28, i === 1 ? accent : COL.dim, lw, window.RondoTheme.c('tile', .85));
      line(ctx, [[200 - out, y + 14], [220 - out, y + 14]], i === 1 ? accent : COL.dim, lw * 1.5);
      if (i === 1 && out > 4) line(ctx, [[156 - out, y], [156, y - 0], [176, y - 10]], COL.faint, lw);
    }
    // object in drawer
    if (open > .5) { ctx.fillStyle = COL.amber; ctx.globalAlpha = smooth((open - .5) * 4); ctx.fillRect(168 - open * 46, 84, 16, 6); ctx.globalAlpha = 1; }
    arm(ctx, [70, 74], [204 - open * 46, 90], lw, .5 + .5 * (1 - open), 64, 64);
  };

  /* ---------- offscreen render cache: one render per (type, variant) per frame ---------- */
  const VARIANTS = 3;
  const OW = 480, OH = 270;
  const cache = {};
  function surface(type, v) {
    const key = type + ':' + v;
    let c = cache[key];
    if (!c) { const cv = document.createElement('canvas'); cv.width = OW; cv.height = OH; c = cache[key] = { cv, ctx: cv.getContext('2d'), stamp: -1 }; }
    return c;
  }
  function render(type, v, t, stamp) {
    const c = surface(type, v);
    if (c.stamp === stamp) return c.cv;
    c.stamp = stamp;
    begin(c.ctx, OW, OH);
    (scenes[type] || scenes.conveyor)(c.ctx, t + v * 2.3, 0.75, v * 1.7 + 0.3);
    return c.cv;
  }
  // draw a scene directly (used by the hero and lanes)
  function draw(ctx, w, h, type, t, lw = 1, s = 0) { begin(ctx, w, h); (scenes[type] || scenes.conveyor)(ctx, t, lw, s); }

  window.RondoScenes = { COL, scenes, begin, floor, belt, parcel, arm, line, box, render, draw, VARIANTS, hash, clamp, smooth, mod };
})();
