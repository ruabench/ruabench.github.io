/* Rondo preview — "live vs. last observation" strip.
   A row of rollout clips drifts left → right across a vertical line. Left of the line each clip plays live;
   the moment a clip touches the line, that frame is the agent's observation and everything right of the line
   stays frozen on it while the world (the live part) keeps going. The badge counts how stale it is. */
(() => {
  'use strict';
  const F = window.RondoFootage, host = document.getElementById('strip');
  if (!host || !F || !F.dirs.length) { if (host) host.hidden = true; return; }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const track = host.querySelector('.strip-track'), line = host.querySelector('.strip-line');
  const PICK = ['C-TR-01', 'WIND-SHIELD-01', 'L-TITRATE-01', 'W-U14', 'F-DEV-01', 'BALL-REFLECT-01', 'R-PICKLE-01', 'CUP-SEARCH-01', 'W-U07', 'L-EXTRACT-01'];
  const dirs = PICK.filter(F.has).concat(F.dirs.filter(d => !PICK.includes(d))).slice(0, 9);
  const byId = id => window.RONDO_TASKS.find(t => F.dir(t) === id);
  const cards = dirs.map(d => {
    const el = document.createElement('div'); el.className = 'sc';
    const v = F.video(d, 'sm', 'sc-live');
    const snap = document.createElement('canvas'); snap.className = 'sc-snap'; snap.width = 480; snap.height = 270;
    const t = byId(d);
    el.append(v, snap);
    el.insertAdjacentHTML('beforeend', `<span class="sc-age"></span><span class="sc-meta"><b>${d}</b>${t ? `<span>${t.name}</span>` : ''}</span>`);
    track.appendChild(el);
    const poster = new Image(); F.whenPosters(() => { poster.src = F.poster(d); });
    return { el, v, poster, snap, sctx: snap.getContext('2d'), age: el.querySelector('.sc-age'), shot: -1, lastAge: '' };
  });
  let W, H, gap, L, lineX, x0 = 0, on = false, prev = 0, vel = 0, lastY = scrollY;
  function measure() {
    const r = host.getBoundingClientRect();
    W = Math.round(Math.min(460, Math.max(240, r.width * .3))); H = Math.round(W * 9 / 16); gap = Math.round(W * .05);
    L = cards.length * (W + gap); lineX = Math.round(r.width * .5);
    track.style.height = H + 'px'; line.style.left = lineX + 'px';
    cards.forEach(c => { c.el.style.width = W + 'px'; c.el.style.height = H + 'px'; });
  }
  measure();
  // cover-crop the current video frame into the snapshot canvas (same framing as object-fit: cover)
  function grab(c) {
    const ctx = c.sctx;
    let v = c.v, vw = v.videoWidth, vh = v.videoHeight;
    if (!vw || v.readyState < 2) {                       // no decoded frame yet: the poster is the observation
      if (!c.poster.complete || !c.poster.naturalWidth) return false;
      v = c.poster; vw = v.naturalWidth; vh = v.naturalHeight;
    }
    const s = Math.max(480 / vw, 270 / vh), w = vw * s, h = vh * s;
    ctx.drawImage(v, (480 - w) / 2, (270 - h) * .55, w, h);
    return true;
  }
  function frame(now) {
    if (!on) { prev = 0; return; }
    const dt = Math.min(64, now - (prev || now)) / 1000; prev = now;
    const dy = Math.abs(scrollY - lastY); lastY = scrollY;
    vel += (Math.min(dy, 120) * 6 - vel) * (1 - Math.exp(-dt / .25));
    if (!reduce) x0 = (x0 + (38 + vel) * dt) % L;
    const vwid = host.clientWidth;
    for (const [i, c] of cards.entries()) {
      // position on a loop of length L, offset so the row spans the whole width
      let x = ((i * (W + gap) + x0) % L) - (W + gap);
      c.el.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
      const visible = x + W > -20 && x < vwid + 20;
      visible ? F.play(c.v) : F.pause(c.v);
      const past = x + W - lineX;                         // how far the card has crossed the line
      if (past <= 0) { c.shot = -1; c.el.style.setProperty('--cut', '100%'); if (c.lastAge) { c.age.textContent = ''; c.lastAge = ''; } continue; }
      if (c.shot < 0) { c.shot = now; c.got = false; }
      if (!c.got) c.got = grab(c);                        // keep trying until the clip has a decoded frame
      const cut = Math.max(0, Math.min(W, lineX - x));    // px from card's left edge to the line
      c.el.style.setProperty('--cut', (cut / W * 100).toFixed(2) + '%');
      const a = ((now - c.shot) / 1000).toFixed(1);
      if (a !== c.lastAge) { c.lastAge = a; c.age.textContent = `observed ${a} s ago`; }
    }
    requestAnimationFrame(frame);
  }
  new IntersectionObserver(es => {
    on = es[0].isIntersecting;
    if (on) requestAnimationFrame(frame); else cards.forEach(c => F.pause(c.v));
  }, { rootMargin: '80px 0px' }).observe(host);
  addEventListener('resize', measure);
})();
