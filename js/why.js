/* RUABench preview — "Why" cards, driven by two short edited clips.
   Latency: a "memory frame" (white border, bleached, RGB-split, glitching in) pops up exactly where the parcel was
   when the agent looked; outside it the live belt keeps going, and a counter shows how stale that look is.
   Budget: two long calm shots (time to think), then a burst of 0.5 s cuts of fast scenes (no time) — the edit rhythm
   is the point; the big word and the budget bar follow the cuts. */
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lat = document.getElementById('why-lat'), bud = document.getElementById('why-bud');
  if (!lat || !bud) return;
  const lv = lat.querySelector('video'), bv = bud.querySelector('video');

  /* ---------- latency: memory frames ---------- */
  // media/why/latency.mp4 (rondo-assets/reel/why_latency.json): parcel centre x (fraction of width) at the moment of each look
  const LOOKS = [{ t: 0.3, x: .32 }, { t: 2.4, x: .55 }, { t: 4.6, x: .22 }];
  const MW = .22, MH = .42, MY = .71, SHOW = 1.75;
  const cv = lat.querySelector('canvas'), cx = cv.getContext('2d'), lateB = lat.querySelector('.lat-late b');
  cv.width = 1280; cv.height = 720;
  const mem = document.createElement('canvas'), mx = mem.getContext('2d', { willReadFrequently: true });
  let look = null;
  function snapshot(L) {
    const vw = lv.videoWidth || 1280, vh = lv.videoHeight || 720;
    const sw = Math.round(MW * vw), sh = Math.round(MH * vh), sx = Math.round((L.x - MW / 2) * vw), sy = Math.round((MY - MH / 2) * vh);
    mem.width = sw; mem.height = sh;
    mx.drawImage(lv, sx, sy, sw, sh, 0, 0, sw, sh);
    // bleach + desaturate, split red/blue sideways, faint scanlines — the look of a remembered frame
    const img = mx.getImageData(0, 0, sw, sh), s = img.data, o = new Uint8ClampedArray(s.length), d = Math.max(3, Math.round(sw / 70));
    const lum = i => .3 * s[i] + .59 * s[i + 1] + .11 * s[i + 2], bl = v => (v - 30) * 1.85 + 95;
    for (let y = 0; y < sh; y++) {
      const row = y * sw, k = y % 3 === 0 ? .84 : 1;
      for (let x = 0; x < sw; x++) {
        const i = (row + x) * 4, ir = (row + Math.min(sw - 1, x + d)) * 4, ib = (row + Math.max(0, x - d)) * 4;
        o[i] = bl(lum(ir)) * k; o[i + 1] = bl(lum(i)) * k; o[i + 2] = bl(lum(ib)) * k; o[i + 3] = 255;
      }
    }
    img.data.set(o); mx.putImageData(img, 0, 0);
  }
  function drawLatency(t) {
    const L = LOOKS.find(l => t >= l.t && t < l.t + SHOW) || null;
    if (L !== look) { look = L; if (L) snapshot(L); lat.classList.toggle('has-mem', !!L); }
    cx.clearRect(0, 0, 1280, 720);
    if (!L) return;
    const age = t - L.t, W = MW * 1280, H = MH * 720, X = (L.x - MW / 2) * 1280, Y = (MY - MH / 2) * 720;
    const pop = Math.min(1, age / .16), s = .86 + .14 * (1 - Math.pow(1 - pop, 3));
    const fade = Math.min(1, (L.t + SHOW - t) / .18);
    cx.save(); cx.globalAlpha = fade;
    cx.translate(X + W / 2, Y + H / 2); cx.scale(s, s); cx.translate(-W / 2, -H / 2);
    cx.shadowColor = 'rgba(0,0,0,.45)'; cx.shadowBlur = 24; cx.fillStyle = '#fff'; cx.fillRect(-6, -6, W + 12, H + 12); cx.shadowBlur = 0;
    const glitch = age < .28 || Math.random() < .035;
    if (glitch) {                                   // slice the frame and shove the slices sideways
      for (let y = 0; y < H;) {
        const h = 5 + Math.random() * 16, dx = (Math.random() - .5) * (age < .28 ? 26 : 10);
        cx.save(); cx.beginPath(); cx.rect(0, y, W, h); cx.clip();
        cx.drawImage(mem, 0, y / H * mem.height, mem.width, h / H * mem.height, dx, y, W, h);
        cx.restore(); y += h;
      }
    } else cx.drawImage(mem, 0, 0, W, H);
    cx.restore();
    lateB.textContent = '+' + age.toFixed(2);
  }

  /* ---------- budget: the cut list of media/why/budget.mp4 (rondo-assets/reel/why_budget.json) ---------- */
  const CUTS = [[0, 'slow'], [2.8, 'slow'], [5.6, 'fast'], [6.1, 'fast'], [6.6, 'fast'], [7.1, 'fast'], [7.6, 'fast'], [8.1, 'fast']];
  const word = bud.querySelector('.bud-word'), scene = bud.querySelector('.bud-scene');
  let cutNo = -1;
  function drawBudget(t) {
    let n = 0; while (n + 1 < CUTS.length && t >= CUTS[n + 1][0]) n++;
    if (n === cutNo) return;
    const was = cutNo >= 0 ? CUTS[cutNo][1] : '', k = CUTS[n][1], fast = k === 'fast';
    cutNo = n;
    bud.classList.toggle('is-fast', fast);
    if (k !== was) { scene.textContent = 'scene · ' + k; word.textContent = fast ? 'Act.' : 'Think.'; }
    if (k !== was || fast) { word.classList.remove('pop'); void word.offsetWidth; word.classList.add('pop'); }   // every fast cut hits
  }

  /* ---------- play only while on screen ---------- */
  let raf = 0;
  const vis = new Set();
  function frame() {
    raf = 0;
    if (lv.readyState >= 2) drawLatency(lv.currentTime);
    if (bv.readyState >= 1) drawBudget(bv.currentTime);
    if (vis.size) raf = requestAnimationFrame(frame);
  }
  const start = v => { if (!v.getAttribute('src')) v.src = v.dataset.src; if (v.paused) v.play().catch(() => {}); };
  if (reduce) return;                                                             // posters only
  const io = new IntersectionObserver(es => {
    for (const e of es) {
      const v = e.target.querySelector('video');
      e.isIntersecting ? (vis.add(v), start(v)) : (vis.delete(v), v.pause());
    }
    if (vis.size && !raf) raf = requestAnimationFrame(frame);
  }, { threshold: .2 });
  io.observe(lat); io.observe(bud);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { lv.pause(); bv.pause(); return; }
    vis.forEach(start); if (vis.size && !raf) raf = requestAnimationFrame(frame);
  });
})();
