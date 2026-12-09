/* Rondo preview — opening shot.
   A real-time agent watches a parcel, thinks for 3.4 s while the conveyor keeps running, then grasps
   where the parcel used to be. The camera then pulls back from that shot: it was one tile in a tilted
   wall of every task. One camera transform drives everything, so the opening shot lands exactly on
   its tile. Afterwards the wall drifts toward the viewer; it no longer follows the pointer. */
(() => {
  'use strict';
  const R = window.RondoScenes, COL = R.COL, clamp = R.clamp, mod = R.mod;
  const root = document.documentElement;
  const intro = document.querySelector('.intro');
  const wall = document.getElementById('wall');
  const stageEl = document.getElementById('stage');
  const TASKS = window.RONDO_TASKS.filter(t => !t.held);
  const F = window.RondoFootage;
  // wall pool: every task that has real footage (named from data.js when we know the name)
  const POOL = F.dirs.length ? F.dirs.map(d => window.RONDO_TASKS.find(t => F.dir(t) === d) || { id: d, name: '', scene: 'conveyor', media: d }) : TASKS;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const params = new URLSearchParams(location.search);
  // the opening shot plays once per tab session: coming back from the leaderboard must not replay it
  const ss = (k, v) => { try { return v === undefined ? sessionStorage.getItem(k) : (sessionStorage.setItem(k, v), v); } catch (e) { return null; } };
  const seen = ss('rua-seen') === '1';
  const backY = parseFloat(ss('rua-y') || '0') || 0;
  const skipWelcome = reduce || params.has('nointro') || (location.hash && location.hash !== '#top') || window.scrollY > 10 || seen;
  addEventListener('pagehide', () => { ss('rua-y', String(window.scrollY)); ss('rua-seen', '1'); });
  const DPR = Math.min(2, window.devicePixelRatio || 1);
  // debug: ?at=8.5 starts the intro clock 8.5 s in (used for screenshots)
  const AT = parseFloat(params.get('at') || '0') * 1000;
  const clock = () => performance.now() + AT;

  // CSS cubic-bezier as a function of time
  function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const X = t => ((ax * t + bx) * t + cx) * t, Y = t => ((ay * t + by) * t + cy) * t, dX = t => (3 * ax * t + 2 * bx) * t + cx;
    return x => {
      if (x <= 0) return 0; if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 8; i++) { const e = X(t) - x, d = dX(t); if (Math.abs(e) < 1e-5 || Math.abs(d) < 1e-6) break; t -= e / d; }
      return Y(clamp(t, 0, 1));
    };
  }
  const easeDistance = bezier(.5, 0, .12, 1);   // leaves gently, travels fast, takes its time to arrive
  const easeFraming = bezier(.62, 0, .2, 1);
  const easeTilt = bezier(.42, 0, .14, 1);      // the wall leans back a beat after the camera starts moving

  /* ---------- geometry ---------- */
  const COLS = 7, TILT = 56, PULL = 2900;
  let vw, vh, tileW, tileH, gap, S, ROWS, Ltot, yTop, Ffinal, Zf, Z0, FW, FH, FL, FT;
  function measure() {
    vw = window.innerWidth; vh = window.innerHeight;
    tileW = Math.round(clamp(vw * 0.3, 250, 620)); tileH = Math.round(tileW * 9 / 16);
    gap = Math.round(tileW * 0.045); S = tileH + gap;
    yTop = -2.2 * vh; Ffinal = -0.14 * vh; Zf = vw < 700 ? 0.9 : 1;
    Z0 = Zf * 1.22;                                   // wall zoom at the start of the pull-back (never far above 1)
    FW = Math.max(vw, vh * 16 / 9); FH = FW * 9 / 16; FL = (vw - FW) / 2; FT = (vh - FH) / 2;
  }
  measure();
  ROWS = Math.ceil(3.5 * vh / S) + 1;

  /* ---------- tiles ---------- */
  const tiles = [];
  const phase = [], drift = new Array(COLS).fill(0), speed = [];
  let hero = null;
  for (let c = 0; c < COLS; c++) {
    phase.push(R.hash(c * 7.1) * 4000);
    speed.push(0.055 + 0.03 * R.hash(c * 3.3));      // tiles per second
    for (let r = 0; r < ROWS; r++) {
      const isHero = c === 3 && r === 0;
      const task = isHero ? TASKS[0] : POOL[(r * COLS + c * 5 + 1) % POOL.length];
      const vdir = !isHero && F.has(F.dir(task)) ? F.dir(task) : null;
      const el = document.createElement('div');
      el.className = 'tile' + (isHero ? ' tile--hero' : '');
      const cv = document.createElement('canvas');
      cv.width = 320; cv.height = 180;
      const vid = vdir ? F.video(vdir, 'sm', 'tile-vid') : null;
      el.appendChild(vid || cv);
      wall.appendChild(el);
      const t = { el, cv, ctx: vid ? null : cv.getContext('2d'), vid, off: R.hash(c * 13.7 + r * 3.1), c, r, task, type: task.scene, v: (c + r) % R.VARIANTS, hero: isHero };
      tiles.push(t);
      if (isHero) hero = t;
    }
  }
  hero.cv.width = 480; hero.cv.height = 270;

  /* The opening shot is its own full-screen element ("film"), outside the wall. Scaling the whole wall
     up to cover the screen made Chrome rasterise a huge 3D layer and drop it (black wall); now the wall
     never scales much above 1 and only the film shrinks (scale ≤ 1) onto the hero tile. */
  const film = document.createElement('div'); film.className = 'film';
  const fcv = document.createElement('canvas'); film.appendChild(fcv);
  wall.after(film);
  const fctx = fcv.getContext('2d');
  function sizeFilm() {
    film.style.left = FL + 'px'; film.style.top = FT + 'px'; film.style.width = FW + 'px'; film.style.height = FH + 'px';
    const w = Math.min(2200, Math.round(FW * DPR));
    if (fcv.width !== w) { fcv.width = w; fcv.height = Math.round(w * 9 / 16); }
  }
  sizeFilm();
  function placeFilm(k, push) {             // k: 0 = full screen, 1 = sitting on the hero tile
    const st = stageEl.getBoundingClientRect(), r = hero.el.getBoundingClientRect();
    const s1 = r.width / FW, x1 = r.left - st.left - FL, y1 = r.top - st.top - FT;
    const s = (1 + push) * (1 - k) + s1 * k;
    const cx = (FW / 2) * (1 - (1 + push)) * (1 - k);   // push-in about the film centre
    const cy = (FH / 2) * (1 - (1 + push)) * (1 - k);
    film.style.transform = `translate3d(${(cx + x1 * k).toFixed(2)}px, ${(cy + y1 * k).toFixed(2)}px, 0) scale(${s.toFixed(5)})`;
    film.style.borderRadius = (10 * k / Math.max(s, 1e-3)).toFixed(1) + 'px';
  }
  function applySizes() {
    Ltot = ROWS * S;
    phase[3] = mod(-tileH / 2 - yTop, Ltot);   // hero tile centred on the wall origin at drift 0
    for (const t of tiles) { t.el.style.width = tileW + 'px'; t.el.style.height = tileH + 'px'; }
  }
  applySizes();
  function placeTiles() {
    for (const t of tiles) {
      const x = (t.c - 3) * (tileW + gap) - tileW / 2;
      const y = yTop + mod(t.r * S + phase[t.c] + drift[t.c] * S, Ltot);
      t.y = y;
      t.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    }
    cull();
  }
  /* 12-09 fix "black flicker on the wall": with the 56° tilt the lower end of the tile band comes toward the viewer
     and passes the 1300 px perspective plane (8–28 tiles behind the camera at common screen sizes). Those tiles are
     below the screen anyway, but the GPU compositor still draws them as huge quads and they flash black; they also
     won the play slots in pickPlaying (huge bounding boxes). Hide every tile whose top edge is below the screen. */
  let camNow = null, PERSP = 1300, POY = .32;
  function readStage() {
    const cs = getComputedStyle(stageEl);
    PERSP = parseFloat(cs.perspective) || 1300;
    const o = (cs.perspectiveOrigin || '').split(' ')[1];
    POY = o && o.endsWith('%') ? parseFloat(o) / 100 : (o ? parseFloat(o) / (stageEl.clientHeight || vh) : .32);
  }
  readStage();
  function cutoffU(cam) {                 // wall-local y (after the -fy shift) that projects onto the screen's bottom edge
    const th = cam.tilt * Math.PI / 180, sn = Math.sin(th), cs = Math.cos(th);
    if (sn < 1e-3) return Infinity;
    const H = stageEl.clientHeight || vh, oy = POY * H;
    return (H / 2) * PERSP / (cam.zoom * cs * PERSP + (H - oy) * sn);
  }
  function cull() {
    if (!camNow) return;
    const u0 = cutoffU(camNow), fy = camNow.fy || 0;
    for (const t of tiles) {
      if (t.y === undefined) continue;
      const hide = t.y - fy > u0 + 2;
      if (hide !== !!t.culled) { t.culled = hide; t.el.style.visibility = hide ? 'hidden' : ''; if (hide && t.vid) F.pause(t.vid); }
    }
  }

  /* ---------- camera ---------- */
  function apply(cam) {
    const moved = !camNow || camNow.tilt !== cam.tilt || camNow.zoom !== cam.zoom || camNow.fy !== cam.fy;
    camNow = cam; if (moved) cull();
    wall.style.transform =
      `translate3d(${(cam.sx || 0).toFixed(2)}px, ${(cam.sy || 0).toFixed(2)}px, 0) scale(${cam.zoom.toFixed(5)}) ` +
      `rotateX(${cam.tilt.toFixed(3)}deg) rotateY(${(cam.pan || 0).toFixed(3)}deg) translate3d(${(-cam.fx).toFixed(2)}px, ${(-cam.fy).toFixed(2)}px, 0)`;
  }

  /* ---------- the opening story ---------- */
  const V = 26;                       // parcel speed, virtual units per second (1 vu = 1 cm)
  const X0 = 6, PW = 24, PH = 16;
  const T_OBS = 1.0, T_THINK = T_OBS, LAT = 3.4, T_ACT0 = T_THINK + LAT, ACT = 1.0, T_ACT1 = T_ACT0 + ACT;
  const T_VERDICT = T_ACT1 + 0.15, STORY_END = T_ACT1 + 1.9, LOOP = 9.5;
  const xObs = X0 + V * T_OBS, aimX = xObs + V * ACT + PW / 2;
  const THOUGHT = [
    `Parcel detected at x = ${((xObs + PW / 2) / 100).toFixed(2)} m, moving right.`,
    'Plan: pre-grasp above parcel → close gripper → lift → place in basket.',
    'Solving grasp pose and approach trajectory…',
    `Target x = ${(aimX / 100).toFixed(2)} m, compensating for 1.0 s of arm motion.`,
  ].join('\n');

  function drawStory(ctx, w, h, tau) {
    R.begin(ctx, w, h);
    const lw = clamp(1.5 * 320 / w, 0.2, 0.8);
    const fs = (px) => `500 ${px}px "JetBrains Mono", monospace`;
    R.floor(ctx, lw, tau);
    R.belt(ctx, lw, tau, V);
    R.line(ctx, [[262, 128], [268, 150], [306, 150], [312, 128]], COL.dim, lw);
    const px = X0 + V * tau;
    R.parcel(ctx, px - 190, 118, 20, 13, lw, COL.ink);
    R.parcel(ctx, px, 118, PW, PH, lw, COL.amber);

    // scanning brackets while observing
    if (tau > 0.35 && tau < T_OBS + 0.35) {
      const a = 1 - Math.abs(Math.sin(tau * 9)) * 0.5, m = 4 + 3 * (1 - clamp((tau - .35) / .6, 0, 1));
      ctx.strokeStyle = window.RondoTheme.c('time', a); ctx.lineWidth = lw * 1.2;
      const x = px - m, y = 118 - PH - m, W = PW + 2 * m, H = PH + 2 * m, k = 4;
      ctx.beginPath();
      ctx.moveTo(x, y + k); ctx.lineTo(x, y); ctx.lineTo(x + k, y);
      ctx.moveTo(x + W - k, y); ctx.lineTo(x + W, y); ctx.lineTo(x + W, y + k);
      ctx.moveTo(x, y + H - k); ctx.lineTo(x, y + H); ctx.lineTo(x + k, y + H);
      ctx.moveTo(x + W - k, y + H); ctx.lineTo(x + W, y + H); ctx.lineTo(x + W, y + H - k);
      ctx.stroke();
    }
    // the stale observation, and how far the world moved since
    if (tau >= T_OBS) {
      ctx.setLineDash([1.6, 1.6]); ctx.strokeStyle = window.RondoTheme.c('ink', .55); ctx.lineWidth = lw;
      ctx.strokeRect(xObs, 118 - PH, PW, PH); ctx.setLineDash([]);
      ctx.fillStyle = window.RondoTheme.c('ink', .6); ctx.font = fs(4.2); ctx.textAlign = 'center';
      ctx.fillText('last observed', xObs + PW / 2, 118 - PH - 4);
      // distance the parcel travelled while the agent was still reasoning (frozen once it acts)
      const pe = Math.min(px, X0 + V * T_ACT0), dx = pe - xObs;
      if (tau >= T_THINK && dx > 3) {
        const y = 140, done = tau >= T_ACT0;
        ctx.strokeStyle = COL.amber; ctx.lineWidth = lw * 1.1;
        ctx.beginPath(); ctx.moveTo(xObs + PW / 2, y - 3); ctx.lineTo(xObs + PW / 2, y + 3);
        ctx.moveTo(xObs + PW / 2, y); ctx.lineTo(pe + PW / 2, y); ctx.lineTo(pe + PW / 2 - 2.5, y - 2); ctx.moveTo(pe + PW / 2, y); ctx.lineTo(pe + PW / 2 - 2.5, y + 2);
        if (done) { ctx.moveTo(pe + PW / 2, y - 3); ctx.lineTo(pe + PW / 2, y + 3); }
        ctx.stroke();
        ctx.fillStyle = COL.amber; ctx.font = fs(5); ctx.textAlign = 'left';
        ctx.fillText(`moved while reasoning: ${(dx / 100).toFixed(2)} m`, xObs + PW / 2, y + 10);
      }
    }
    // aim marker while acting
    if (tau >= T_ACT0 - 0.05) {
      ctx.setLineDash([1.2, 1.8]); ctx.strokeStyle = window.RondoTheme.c('miss', .8); ctx.lineWidth = lw;
      ctx.beginPath(); ctx.moveTo(aimX, 74); ctx.lineTo(aimX, 128); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = COL.coral; ctx.font = fs(4.2); ctx.textAlign = 'left'; ctx.fillText('aim', aimX + 3, 78);
    }
    // the arm
    const HOV = [176, 70], ABOVE = [aimX, 84], GRASP = [aimX, 99];
    let tip = HOV, open = 1;
    if (tau < T_ACT0) { tip = [HOV[0] + Math.sin(tau * 1.1) * 1.5, HOV[1] + Math.sin(tau * 1.7) * 1.2]; }
    else if (tau < T_ACT1) {
      const a = (tau - T_ACT0) / ACT;
      if (a < .65) { const e = R.smooth(a / .65); tip = [HOV[0] + (ABOVE[0] - HOV[0]) * e, HOV[1] + (ABOVE[1] - HOV[1]) * e]; }
      else { const e = R.smooth((a - .65) / .25); tip = [ABOVE[0], ABOVE[1] + (GRASP[1] - ABOVE[1]) * e]; }
      open = a > .85 ? 1 - R.smooth((a - .85) / .15) : 1;
    } else {
      const e = R.smooth((tau - T_ACT1 - .35) / 1.2);
      tip = [GRASP[0], GRASP[1] + (ABOVE[1] - GRASP[1]) * e]; open = 0;
    }
    R.arm(ctx, [150, 14], tip, lw * 1.1, open, 58, 58);
    // empty grasp flash
    if (tau > T_ACT1 - .05 && tau < T_ACT1 + .9) {
      const a = 1 - (tau - T_ACT1) / .9;
      ctx.strokeStyle = window.RondoTheme.c('miss', a); ctx.lineWidth = lw * 1.4;
      ctx.beginPath(); ctx.arc(GRASP[0], GRASP[1] + 10, 6 + (1 - a) * 10, 0, Math.PI * 2); ctx.stroke();
    }
  }

  /* ---------- opening reel: real footage, digital push-ins, hard cuts ---------- */
  const REEL = window.RONDO_REEL && F.has('C-TR-01') ? window.RONDO_REEL : null;
  const $ = id => document.getElementById(id);
  const elSim = $('st-sim'), elCap = $('reel-cap'), elId = $('reel-id'), elFlash = $('reel-flash'), elTicks = $('reel-ticks');
  let reel = null, cutNo = -1, reelStarted = false, reelAsked = false, reelReady = false, reelURL = null, reelAbort = null;
  const elLoad = $('reel-load'), elLoadBar = elLoad && elLoad.querySelector('i'), elLoadPct = elLoad && elLoad.querySelector('b');
  // the last shot pulls out; the page's own pull-back starts this long before the reel ends, so both read as one move
  const PULL_LEAD = 1.7;
  if (REEL) {
    reel = document.createElement('video');
    reel.className = 'film-vid'; reel.muted = true; reel.playsInline = true; reel.preload = 'auto';
    reel.setAttribute('muted', ''); reel.setAttribute('playsinline', '');
    reel.poster = 'media/reel-first.jpg?v=1209a';
    film.appendChild(reel);
    if (elTicks) elTicks.innerHTML = REEL.cuts.map(c => `<i style="flex:${(REEL.cuts[REEL.cuts.indexOf(c) + 1]?.t ?? REEL.dur) - c.t}"></i>`).join('');
    reel.addEventListener('playing', () => { reelStarted = true; }, { once: true });
    const RT = parseFloat(params.get('reelt') || '0');                  // debug: start the reel part-way
    if (RT) reel.addEventListener('loadedmetadata', () => { reel.currentTime = RT; }, { once: true });
  }
  /* The reel is always the 1440p cut. It is downloaded completely before it starts, so it can never stall
     mid-shot on a slow link; meanwhile the first frame is on screen with a progress bar. */
  const REEL_SRC = 'media/reel.mp4?v=1209a';
  function reelFail() {                                  // cannot be loaded or played at all: go straight to the wall
    if (phaseName !== 'welcome') return;
    elLoad && elLoad.classList.remove('is-on');
    pullBack();
  }
  function reelLoaded() {
    reelReady = true;
    F.releasePosters();
    elLoad && elLoad.classList.remove('is-on');
  }
  function useSrc(src) {
    reel.addEventListener('canplaythrough', reelLoaded, { once: true });
    reel.addEventListener('error', reelFail, { once: true });
    reel.src = src; reel.load();
  }
  function loadReel() {
    elLoad && elLoad.classList.add('is-on');
    // file:// (local preview) cannot be fetched; the file is on disk anyway, so play it directly
    if (location.protocol === 'file:' || !window.fetch || !window.ReadableStream || !window.AbortController) { useSrc(REEL_SRC); return; }
    reelAbort = new AbortController();
    fetch(REEL_SRC, { signal: reelAbort.signal }).then(async res => {
      if (!res.ok || !res.body) throw new Error('HTTP ' + res.status);
      const total = +res.headers.get('content-length') || 0, rd = res.body.getReader(), parts = [];
      let got = 0;
      for (;;) {
        const { done, value } = await rd.read();
        if (done) break;
        parts.push(value); got += value.length;
        if (total && elLoadBar) {
          const f = Math.min(1, got / total);
          elLoadBar.style.transform = `scaleX(${f.toFixed(3)})`;
          if (elLoadPct) elLoadPct.textContent = Math.round(f * 100) + '%';
        }
      }
      if (phaseName !== 'welcome') return;               // visitor skipped while it was downloading
      reelURL = URL.createObjectURL(new Blob(parts, { type: 'video/mp4' }));
      useSrc(reelURL);
    }).catch(err => {
      if (err && err.name === 'AbortError') return;
      if (phaseName === 'welcome') useSrc(REEL_SRC);     // fetch refused: let the video element try the file itself
    });
  }
  function freeReel() {
    if (reelAbort) { reelAbort.abort(); reelAbort = null; }
    if (!reel) return;
    reel.pause(); reel.removeAttribute('src'); reel.load();
    if (reelURL) { URL.revokeObjectURL(reelURL); reelURL = null; }
  }
  function updateReel(t) {
    if (elSim) elSim.textContent = t.toFixed(2);
    let k = 0; while (k + 1 < REEL.cuts.length && t >= REEL.cuts[k + 1].t) k++;
    if (k !== cutNo) {
      cutNo = k; const c = REEL.cuts[k];
      elCap.innerHTML = `<span>${c.cap}</span>`;
      elCap.classList.toggle('is-last', k === REEL.cuts.length - 1);
      if (elId) elId.textContent = c.id + ' · sim';
      if (elTicks) elTicks.querySelectorAll('i').forEach((el, j) => el.classList.toggle('on', j <= k));
      elFlash.classList.remove('go'); void elFlash.offsetWidth; elFlash.classList.add('go');
    }
  }

  /* ---------- tile painting ---------- */
  let frameNo = 0;
  function paintTiles(t, all) {
    frameNo++;
    for (const tl of tiles) {
      if (tl.hero || tl.vid) continue;
      if (!all && (tl.r + tl.c + frameNo) % 3) continue;      // a third of the tiles per frame
      const src = R.render(tl.type, tl.v, t, frameNo);
      tl.ctx.clearRect(0, 0, 320, 180);
      tl.ctx.drawImage(src, 0, 0, 320, 180);
    }
  }

  /* ---------- phases ---------- */
  let phaseName = 'welcome', t0 = performance.now(), pullStart = 0, raf = 0, prev = 0, storyTau = 0;
  let driftAmt = 0, lastLeave = -1, lastScroll = -1e9;
  const copy = intro.querySelector('.intro-copy'), stage = document.getElementById('stage');
  function setPhase(n) { phaseName = n; root.dataset.intro = n; }

  function frame(raw) {
    raf = 0;
    const now = raw + AT;
    const dt = Math.min(64, now - (prev || now)); prev = now;
    const t = now / 1000;
    if (phaseName === 'welcome') {
      apply({ fx: 0, fy: 0, tilt: 0, zoom: Z0 });
      placeFilm(0, 0);
      if (reel) {
        if (reelReady && !reelAsked) { reelAsked = true; t0 = now; reel.play().catch(reelFail); }   // start only once fully loaded
        const rt = reel.currentTime;
        if (reelStarted) updateReel(rt);
        if (reelStarted && (rt >= REEL.dur - PULL_LEAD || reel.ended)) pullBack();
      } else {
        storyTau = (now - t0) / 1000;
        drawStory(fctx, fcv.width, fcv.height, storyTau);
        if (storyTau >= STORY_END) pullBack(t0 + STORY_END * 1000);
      }
    } else if (phaseName === 'wall') {
      const p = clamp((now - pullStart) / PULL, 0, 1);
      storyTau += dt / 1000;
      // A (0–.6): the film shrinks onto its tile while the wall settles back; B (.6–1): the wall leans back
      const a = clamp(p / .6, 0, 1), b = clamp((p - .6) / .4, 0, 1), ea = easeDistance(a);
      const zoom = Math.exp(Math.log(Z0) + (Math.log(Zf) - Math.log(Z0)) * ea);
      apply({ fx: 0, fy: Ffinal * easeFraming(a), tilt: TILT * easeTilt(b), zoom });
      if (a < 1) { if (!reel) drawStory(fctx, fcv.width, fcv.height, storyTau); placeFilm(ea, reel ? 0 : 0.035); }
      if (reel && reelStarted && elSim) elSim.textContent = reel.currentTime.toFixed(2);
      if (!reel && a > .5) drawStory(hero.ctx, hero.cv.width, hero.cv.height, storyTau);
      film.classList.toggle('is-gone', a >= 1);
      if (p >= .75) logoPlay();           // the wall is leaning back: hand the tagline over to the logo now
      if (p >= 1) settle();
    } else {
      // ready: drift toward the viewer. Scrolling only fades/moves
      // composited layers (copy + stage); the wall's own scale never changes, so it never re-rasters.
      const sc = clamp(window.scrollY / vh, 0, 1.2), leave = clamp(sc * 1.6, 0, 1);
      if (Math.abs(leave - lastLeave) > 0.002) {
        lastLeave = leave;
        copy.style.transform = `translate3d(0, calc(-50% - ${(leave * 80).toFixed(1)}px), 0)`;
        copy.style.opacity = Math.max(0, 1 - leave * 1.2).toFixed(3);
        stage.style.opacity = (1 - leave * 0.6).toFixed(3);
      }
      const scrolling = now - lastScroll < 160;
      driftAmt = Math.min(1, driftAmt + dt / 2400);
      for (let c = 0; c < COLS; c++) drift[c] += speed[c] * driftAmt * dt / 1000;
      apply({ fx: 0, fy: Ffinal, tilt: TILT, zoom: Zf });   // wall holds still: no pointer sway
      storyTau = mod(storyTau + dt / 1000, LOOP);
      if (!hero.vid && !scrolling && frameNo % 3 === 0) drawStory(hero.ctx, hero.cv.width, hero.cv.height, storyTau);
      placeTiles();
      // while the page is scrolling, keep the canvases still: scroll smoothness beats tile animation
      if (!scrolling) paintTiles(t, false);
      else frameNo++;
    }
    if (phaseName !== 'ready') paintTiles(t, false);
    if (phaseName !== 'welcome') pickPlaying(now);
    if (phaseName !== 'ready' || window.scrollY < vh * 1.15) raf = requestAnimationFrame(frame);
  }
  const run = () => { if (!raf) { prev = 0; raf = requestAnimationFrame(frame); } };

  function pullBack(at) {
    if (phaseName !== 'welcome') return;
    pullStart = typeof at === 'number' ? at : clock();
    storyTau = Math.max(storyTau, (pullStart - t0) / 1000);
    if (hero.vid) {                                   // the tile under the film continues the last shot (C-TR-01)
      const last = REEL ? REEL.cuts[REEL.cuts.length - 1] : null;
      const srcT = reel && reelStarted && last ? 2.0 + (REEL.dur - last.t) : 0;
      hero.vid.addEventListener('loadedmetadata', () => { hero.vid.currentTime = srcT; }, { once: true });
      F.play(hero.vid);
      if (hero.vid.readyState >= 1) hero.vid.currentTime = srcT;
    }
    if (reel && !reelStarted) { freeReel(); elLoad && elLoad.classList.remove('is-on'); }   // skipped before it played
    F.releasePosters();
    setPhase('wall');
    run();
  }
  /* the tagline hands over to the logo: it animates once, then stays as a still */
  const heroLogo = document.querySelector('#hero-logo svg');
  function logoStill() { root.classList.add('logo-on', 'logo-static'); }
  let logoDone = false;
  function logoPlay() {
    if (logoDone) return; logoDone = true;
    if (!heroLogo || reduce) return logoStill();
    heroLogo.classList.add('play');
    root.classList.add('logo-on');
  }
  function settle() {
    ss('rua-seen', '1');
    logoPlay();
    setPhase('ready');
    film.classList.add('is-gone');
    fcv.width = fcv.height = 1;                       // free the big film texture
    freeReel();
    wall.style.willChange = 'auto';                   // let the wall re-rasterise at its final scale
    requestAnimationFrame(() => { wall.style.willChange = ''; });
    storyTau = 0;
  }

  /* ---------- footage: play only the tiles nearest the centre of the screen ---------- */
  const vtiles = tiles.filter(t => t.vid);
  const MAXPLAY = vw < 700 ? 6 : 16;
  // once the camera has landed, the hero tile cross-fades from the line drawing to the real rollout
  const heroDir = F.dir(TASKS[0]);
  if (F.has(heroDir)) { hero.vid = F.video(heroDir, 'sm', 'tile-vid tile-vid--hero'); hero.el.insertBefore(hero.vid, hero.cv.nextSibling); vtiles.push(hero); }
  let lastPick = 0;
  function pickPlaying(now, force) {
    if (!vtiles.length || (!force && now - lastPick < 450)) return;
    lastPick = now;
    if (phaseName === 'welcome' || window.scrollY > vh * 1.1 || document.hidden) { vtiles.forEach(t => F.pause(t.vid)); return; }
    const cx = vw / 2, cy = vh * .5, vis = [];
    for (const t of vtiles) {
      if (t.culled) { F.pause(t.vid); continue; }
      const b = t.el.getBoundingClientRect();
      if (b.right < 0 || b.left > vw || b.bottom < 0 || b.top > vh || b.width < 40) { F.pause(t.vid); continue; }
      vis.push([Math.hypot((b.left + b.right) / 2 - cx, (b.top + b.bottom) / 2 - cy) / Math.sqrt(b.width), t]);
    }
    vis.sort((a, b) => a[0] - b[0]);
    vis.forEach(([, t], i) => i < MAXPLAY ? F.play(t.vid, t.off) : F.pause(t.vid));
  }

  /* ---------- start ---------- */
  placeTiles();
  paintTiles(0, true);
  // show the page once it sits where it should (the head script hid it); a short wait lets smooth-scroll settle
  const reveal = () => setTimeout(() => { const h = document.documentElement; h.classList.add('jumped'); h.classList.remove('jump'); }, 140);
  if (skipWelcome) {
    ss('rua-seen', '1');
    if (seen && backY > 10 && !location.hash) {          // returning from another page: land where we left
      if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
      requestAnimationFrame(() => requestAnimationFrame(() => { scrollTo(0, backY); reveal(); }));
    }
    const target = location.hash && location.hash !== '#top' && document.querySelector(location.hash);
    if (target) {                                         // arriving with an anchor: jump there before the page is shown
      if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
      requestAnimationFrame(() => requestAnimationFrame(() => {
        scrollTo(0, target.getBoundingClientRect().top + window.scrollY - 10);
        reveal();
      }));
    }
    else if (!(seen && backY > 10 && !location.hash)) reveal();   // nothing to jump to: never leave the page hidden
    root.classList.add('no-delay');
    logoStill();
    film.classList.add('is-gone'); fcv.width = fcv.height = 1;
    freeReel();
    F.releasePosters();
    driftAmt = 1;
    setPhase('ready');
    apply({ fx: 0, fy: Ffinal, tilt: TILT, zoom: Zf });
    drawStory(hero.ctx, hero.cv.width, hero.cv.height, 2);
    run();
  } else {
    setPhase('welcome');
    if (reel) loadReel(); else F.releasePosters();
    apply({ fx: 0, fy: 0, tilt: 0, zoom: Z0 });
    placeFilm(0, 0);
    run();
    const hurry = () => { if (!AT) pullBack(); };
    const SKIPAT = parseFloat(params.get('skipat') || '0');
    if (SKIPAT) setTimeout(hurry, SKIPAT);
    for (const type of ['wheel', 'touchmove', 'keydown']) addEventListener(type, hurry, { once: true, passive: true });
    document.getElementById('skip').addEventListener('click', hurry);
  }

  addEventListener('scroll', () => { lastScroll = performance.now() + AT; run(); if (window.scrollY > vh * 1.1) pickPlaying(0, true); }, { passive: true });
  addEventListener('resize', () => {
    measure(); applySizes(); readStage(); placeTiles();
    if (phaseName !== 'ready') sizeFilm();
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) run(); });
})();
