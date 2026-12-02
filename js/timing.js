/* RUABench preview — "Same agent. Same thought. Four clocks." on real footage.
   One expert rollout (media/why/clocks.mp4, TRACK-CLEAR-01) is replayed four times on a shared wall clock.
   Each decision = reason for L wall seconds, then act for 1 s of simulated motion. While reasoning, simulation
   time runs at rho × wall time (offline: not at all); online regimes also act at rho. Each video is driven to
   its lane's simulation time. Illustrates the clocks, not any agent's score. */
(() => {
  'use strict';
  const MODES = [
    { name: 'Offline', sub: String.raw`\rho = 0`, rho: 0 },
    { name: 'Online-Slow', sub: String.raw`\rho = 0.125`, rho: 0.125 },
    { name: 'Online-Medium', sub: String.raw`\rho = 0.25`, rho: 0.25 },
    { name: 'Online-Real-Time', sub: String.raw`\rho = 1`, rho: 1 },
  ];
  const ACT = 1.0, SRC = 'media/why/clocks.mp4', POSTER = 'media/why/clocks.jpg', DUR = 24.0, HOLD = 1.6;
  const box = document.getElementById('clocks'); if (!box) return;
  const latEl = document.getElementById('lat'), latVal = document.getElementById('lat-val');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

  // where a lane is at wall time tau: phase, simulation time, and the video rate for that phase
  function at(L, rho, tau) {
    const actW = rho ? ACT / rho : ACT, cycW = L + actW, simC = rho * L + ACT;
    const n = Math.floor(tau / cycW), r = tau - n * cycW;
    if (r < L) return { k: rho ? 'think' : 'paused', s: n * simC + rho * r, rate: rho };
    return { k: 'act', s: n * simC + rho * L + (rho || 1) * (r - L), rate: rho || 1 };
  }
  const lanes = MODES.map(m => {
    const el = document.createElement('article'); el.className = 'clk';
    el.innerHTML = `<div class="clk-media"><video muted playsinline preload="none" poster="${POSTER}" aria-hidden="true"></video>
        <span class="clk-state"></span><div class="clk-t"><span class="w">${tex(String.raw`t_{\text{wall}}`)} <b>0.0</b></span><span class="s">${tex(String.raw`t_{\text{sim}}`)} <b>0.0</b></span></div></div>
      <canvas aria-hidden="true"></canvas><div class="clk-name">${m.name}</div><div class="clk-sub">${tex(m.sub)}</div>`;
    box.appendChild(el);
    const v = el.querySelector('video'); v.muted = true;
    return { m, el, v, cv: el.querySelector('canvas'), st: el.querySelector('.clk-state'), w: el.querySelector('.w b'), s: el.querySelector('.s b'), k: '' };
  });

  let L = +latEl.value, t0 = 0, raf = 0, inView = false, holdUntil = 0, TMAX = DUR;
  // the four players share one download: Chrome lets only one request per URL fill the cache at a time,
  // so four <video src=same> would make three of them wait for the first to finish
  let blobURL = null, loading = false, ready = false;
  function load() {
    if (loading) return; loading = true;
    const use = u => { lanes.forEach(ln => { ln.v.preload = 'auto'; ln.v.src = u; }); };
    let n = 0; const ok = () => { if (++n === lanes.length) { ready = true; restart(); } };
    lanes.forEach(ln => ln.v.addEventListener('loadeddata', ok, { once: true }));
    lanes.forEach(ln => { ln.st.textContent = 'loading'; });
    if (!window.fetch || location.protocol === 'file:') return use(SRC);
    fetch(SRC).then(r => { if (!r.ok) throw 0; return r.blob(); })
      .then(b => { blobURL = URL.createObjectURL(b); use(blobURL); }).catch(() => use(SRC));
  }
  const wallEnd = () => DUR - .3;                                  // the real-time lane reaches the end of the footage first
  function restart() {
    L = +latEl.value; latVal.textContent = L.toFixed(1);
    t0 = performance.now(); holdUntil = 0; TMAX = wallEnd();
    for (const ln of lanes) { ln.k = ''; if (ln.v.readyState >= 1) ln.v.currentTime = 0; }
    kick();
  }
  function drawBar(ln, tau) {
    const c = ln.cv, dpr = Math.min(2, devicePixelRatio || 1), W = c.clientWidth, H = c.clientHeight;
    if (c.width !== Math.round(W * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
    x.fillStyle = 'rgba(255,255,255,.07)'; x.fillRect(0, 0, W, H);
    const amber = css('--time') || '#f5b041', ink = css('--ink') || '#eee';
    const step = TMAX / W;                                         // one pixel of wall time
    for (let px = 0; px < W * Math.min(1, tau / TMAX); px++) {
      const p = at(L, ln.m.rho, px * step);
      x.fillStyle = p.k === 'act' ? ink : amber;
      x.globalAlpha = p.k === 'paused' ? (px % 4 < 2 ? .75 : .2) : 1;
      x.fillRect(px, 0, 1, H);
    }
    x.globalAlpha = 1;
  }
  function frame(now) {
    raf = 0;
    if (!inView) return;
    if (!ready) { load(); return; }
    const tau = Math.min(TMAX, (now - t0) / 1000);
    for (const ln of lanes) {
      const p = at(L, ln.m.rho, tau), v = ln.v;
      if (p.k !== ln.k) {
        ln.k = p.k;
        ln.el.classList.toggle('is-think', p.k === 'think'); ln.el.classList.toggle('is-paused', p.k === 'paused'); ln.el.classList.toggle('is-act', p.k === 'act');
        ln.st.textContent = p.k === 'act' ? 'acting' : p.k === 'paused' ? 'reasoning · world paused' : 'reasoning · world moves';
      }
      // keep the footage on this lane's simulation clock: rate for the phase, re-seek if it drifts
      const done = tau >= TMAX;
      if (done || p.rate === 0) { if (!v.paused) v.pause(); }
      else {
        if (Math.abs(v.playbackRate - p.rate) > 1e-3) { try { v.playbackRate = p.rate; } catch (e) {} }
        if (v.paused) v.play().catch(() => {});
      }
      if (v.readyState >= 1 && !v.seeking && Math.abs(v.currentTime - p.s) > .3) v.currentTime = Math.min(DUR - .05, p.s);
      ln.w.textContent = tau.toFixed(1); ln.s.textContent = p.s.toFixed(1);
      drawBar(ln, tau);
    }
    if (tau >= TMAX) { if (!holdUntil) holdUntil = now + HOLD * 1000; else if (now >= holdUntil) { restart(); return; } }
    raf = requestAnimationFrame(frame);
  }
  function kick() { if (!ready) { if (inView) load(); return; } if (!raf && inView) raf = requestAnimationFrame(frame); }
  latEl.addEventListener('input', () => { latVal.textContent = (+latEl.value).toFixed(1); });
  latEl.addEventListener('change', restart);
  document.getElementById('run').addEventListener('click', () => { inView = true; restart(); });
  if (!reduce) new IntersectionObserver(es => {
    const was = inView; inView = es[0].isIntersecting;
    if (inView && !was) restart();
    if (!inView) lanes.forEach(ln => ln.v.pause());
  }, { threshold: .25 }).observe(box);
  document.addEventListener('visibilitychange', () => { if (document.hidden) lanes.forEach(ln => ln.v.pause()); else kick(); });
})();
