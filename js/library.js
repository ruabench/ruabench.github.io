/* RUABench preview — video library (every encoded rollout, full length) + the shared player dialog.
   window.RondoPlayer.open(dir) is also used by the task cards. Deep link: #v=<TASK-ID>. */
(() => {
  'use strict';
  const F = window.RondoFootage, M = window.RONDO_MEDIA || {};
  // every task of the official grouped list that has footage, in list order; d = path under media/
  const GROUPS = window.RONDO_GROUPS || [];
  const items = GROUPS.flatMap(G => G.secs.flatMap(sec => sec.items.filter(it => it.v && M[G.dir + it.id] && M[G.dir + it.id].dur).map(it => {
    const d = G.dir + it.id, m = M[d];
    return { d, g: G.k, gname: G.name, no: it.no, id: it.id, name: it.name, held: sec.name === 'Composite', dur: m.dur, close: false };   // old close-ups are 6 s clips from earlier runs: off
  })));
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`.replace(/:60$/, ':59');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const srcLabel = it => `Expert rollout · ${it.gname}`;
  const label = it => `${it.no} · ${it.id}` + (it.held ? ' · composite' : '');

  /* ---------- player dialog ---------- */
  const pl = document.createElement('dialog'); pl.className = 'pl';
  pl.innerHTML = `<div class="pl-top">
      <div class="pl-head"><span class="pl-id"></span><span class="pl-name"></span><span class="pl-meta"></span></div>
      <div class="pl-acts"><button class="pl-link" type="button">Copy link</button><button class="pl-x" type="button" aria-label="Close">×</button></div>
    </div>
    <div class="pl-views"></div>
    <div class="pl-stage"><video class="pl-vid" controls playsinline preload="auto"></video>
      <button class="pl-nav pl-prev" type="button" aria-label="Previous video">‹</button><button class="pl-nav pl-next" type="button" aria-label="Next video">›</button></div>
    <div class="pl-foot"><span class="pl-count"></span><span class="pl-keys">← → next video · space play/pause · esc close</span></div>`;
  document.body.appendChild(pl);
  const vid = pl.querySelector('.pl-vid'), views = pl.querySelector('.pl-views');
  vid.muted = true; vid.setAttribute('muted', '');
  let cur = -1, view = 'md';

  /* ---------- genie (macOS Dock minimize): the player is drawn into a canvas strip by strip; each strip moves
     between the player box and the tile box, the strips nearest the tile first, so the sides curve like the Dock's
     genie. Open runs it backwards (out of the tile), close forwards (into the tile). ---------- */
  const reduceM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gcv = document.createElement('canvas'); gcv.className = 'genie'; gcv.setAttribute('aria-hidden', 'true');
  const gx = gcv.getContext('2d');
  let origin = null, gRaf = 0;
  const visibleRect = el => { if (!el || !el.isConnected) return null; const r = el.getBoundingClientRect();
    return r.width > 4 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth ? r : null; };
  function genie(img, iw, ih, from, to, dir, done) {       // dir 1: from → to (close) · dir -1: to → from (open)
    cancelAnimationFrame(gRaf);
    const dpr = Math.min(devicePixelRatio || 1, 2);
    gcv.width = innerWidth * dpr; gcv.height = innerHeight * dpr; gx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (gcv.parentNode !== pl) pl.appendChild(gcv);       // inside the dialog: the top layer covers everything else
    gcv.style.display = 'block';
    const N = 200, DUR = dir > 0 ? 560 : 520, LAG = 0.85, down = to.top + to.height / 2 > from.top + from.height / 2;
    const e3 = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    const t0 = performance.now();
    const frame = now => {
      let t = Math.min(1, (now - t0) / DUR); const T = dir > 0 ? t : 1 - t;
      gx.clearRect(0, 0, innerWidth, innerHeight);
      let prevY = null;
      for (let k = 0; k <= N; k++) {
        const v = k / N, near = down ? v : 1 - v;              // strips nearest the tile travel first
        const p = e3(Math.max(0, Math.min(1, (T * (1 + LAG) - LAG * (1 - near)))));
        const y = from.top + v * from.height + ((to.top + v * to.height) - (from.top + v * from.height)) * p;
        const l = from.left + (to.left - from.left) * p, w = from.width + (to.width - from.width) * p;
        if (prevY !== null && k > 0) {
          const sy = (k - 1) / N * ih, sh = ih / N;
          gx.drawImage(img, 0, sy, iw, sh, l, Math.min(prevY, y), w, Math.abs(y - prevY) + .75);
        }
        prevY = y;
      }
      if (t < 1) gRaf = requestAnimationFrame(frame); else { gcv.style.display = 'none'; done && done(); }
    };
    gRaf = requestAnimationFrame(frame);
  }
  function snapshot(source) {                                // the current video frame, or the poster
    const c = document.createElement('canvas'), w = source.videoWidth || source.naturalWidth || 960, h = source.videoHeight || source.naturalHeight || 720;
    c.width = Math.min(960, w); c.height = Math.round(c.width * h / w);
    try { c.getContext('2d').drawImage(source, 0, 0, c.width, c.height); } catch (e) { return null; }
    return c;
  }
  function genieOpen(from) {
    const r0 = visibleRect(from); if (!r0 || reduceM) return;
    const fv = from.querySelector('video'), src = fv && fv.readyState >= 2 ? fv : from.querySelector('img');
    if (!src) return;
    pl.classList.add('is-genie');
    requestAnimationFrame(() => {
      const r1 = vid.getBoundingClientRect(), snap = snapshot(src);
      if (!snap) { pl.classList.remove('is-genie'); return; }
      genie(snap, snap.width, snap.height, r1, r0, -1, () => pl.classList.remove('is-genie'));
    });
  }
  function closeWithGenie() {
    const r0 = visibleRect(origin);
    if (!r0 || reduceM || !pl.open) return pl.close();
    const r1 = vid.getBoundingClientRect(), snap = snapshot(vid.readyState >= 2 ? vid : Object.assign(new Image(), { src: vid.poster }));
    if (!snap) return pl.close();
    pl.classList.add('is-genie', 'is-closing');
    genie(snap, snap.width, snap.height, r1, r0, 1, () => { pl.close(); pl.classList.remove('is-genie', 'is-closing'); });
  }

  function load(i, k) {
    const it = items[i]; cur = i; view = k; custom = null;
    pl.querySelector('.pl-id').textContent = label(it);
    pl.querySelector('.pl-name').textContent = it.name;
    pl.querySelector('.pl-meta').textContent = k === 'close' ? 'Close-up camera' : `${srcLabel(it)} · ${mmss(it.dur)}`;
    views.innerHTML = it.close ? `<button class="chip-btn${k === 'md' ? ' is-on' : ''}" data-k="md" type="button">Scene camera</button><button class="chip-btn${k === 'close' ? ' is-on' : ''}" data-k="close" type="button">Close-up</button>` : '';
    pl.querySelector('.pl-count').textContent = `${i + 1} / ${items.length}`;
    vid.poster = F.poster(it.d);
    vid.src = F.src(it.d, k);
    vid.play().catch(() => {});
    try { history.replaceState(null, '', '#v=' + it.d); } catch (e) {}
  }
  function open(d, k = 'md', from) {
    const i = items.findIndex(it => it.d === d) >= 0 ? items.findIndex(it => it.d === d) : items.findIndex(it => it.id === d); if (i < 0) return false;
    const fresh = !pl.open;
    if (fresh) { origin = from || null; pl.showModal(); dispatchEvent(new Event('rondo-player-open')); }
    load(i, k);
    if (fresh) genieOpen(from);
    return true;
  }
  // a clip that is not in the library (e.g. dexterous-hand rollouts): {id, name, meta, src, poster}
  let custom = null;
  function openItem(it, from) {
    const fresh = !pl.open;
    if (fresh) { origin = from || null; pl.showModal(); dispatchEvent(new Event('rondo-player-open')); }
    custom = it; cur = -1;
    pl.querySelector('.pl-id').textContent = it.id; pl.querySelector('.pl-name').textContent = it.name || '';
    pl.querySelector('.pl-meta').textContent = it.meta || ''; views.innerHTML = ''; pl.querySelector('.pl-count').textContent = '';
    pl.classList.add('is-single');
    vid.poster = it.poster || ''; vid.src = it.src; vid.play().catch(() => {});
    if (fresh) genieOpen(from);
  }
  const step = s => { if (custom) return; load((cur + s + items.length) % items.length, 'md'); pl.classList.remove('is-single'); };
  pl.addEventListener('close', () => {
    origin = null; custom = null; pl.classList.remove('is-single');
    vid.pause(); vid.removeAttribute('src'); vid.load();
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    dispatchEvent(new Event('rondo-player-close'));
  });
  pl.addEventListener('click', e => {
    if (e.target === pl || e.target.closest('.pl-x')) return closeWithGenie();
    if (e.target.closest('.pl-prev')) return step(-1);
    if (e.target.closest('.pl-next')) return step(1);
    const v = e.target.closest('.pl-views .chip-btn'); if (v && v.dataset.k !== view) return load(cur, v.dataset.k);
    const l = e.target.closest('.pl-link');
    if (l) {
      const url = location.origin + location.pathname + '#v=' + items[cur].d;
      const done = () => { l.textContent = 'Link copied'; setTimeout(() => { l.textContent = 'Copy link'; }, 1600); };
      navigator.clipboard ? navigator.clipboard.writeText(url).then(done, () => prompt('Link to this video', url)) : prompt('Link to this video', url);
    }
  });
  pl.addEventListener('cancel', e => { e.preventDefault(); closeWithGenie(); });   // Esc → genie too
  pl.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); step(e.key === 'ArrowRight' ? 1 : -1); }
    else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); vid.paused ? vid.play().catch(() => {}) : vid.pause(); }
  });
  window.RondoPlayer = { open, openItem, items };

  /* ---------- library: a 3D ring of tiles ---------- */
  const grid = document.getElementById('lib-grid'), bar = document.getElementById('lib-bar');
  if (grid) {
    const reduceM = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
    grid.className = 'lib-ring';
    grid.innerHTML = `<div class="ring-cam"><div class="ring"></div></div>
      <button class="ring-nav ring-prev" type="button" aria-label="Turn left">‹</button><button class="ring-nav ring-next" type="button" aria-label="Turn right">›</button>
      <div class="ring-cap" aria-live="polite"><b></b><span></span><i></i></div><div class="ring-hint">${fine ? 'drag to spin · click a video to watch' : 'swipe to spin · tap a video to watch'}</div>`;
    const ringEl = grid.querySelector('.ring'), cap = grid.querySelector('.ring-cap');
    const tiles = items.map(it => {
      const a = document.createElement('a');
      a.className = 'ring-tile'; a.href = '#v=' + it.d; a.dataset.d = it.d;
      a.setAttribute('aria-label', `Play ${it.id}${it.name ? ' — ' + it.name : ''} (${mmss(it.dur)})`);
      a.innerHTML = `<div class="rt-f"><img alt="" decoding="async" draggable="false"><span class="rt-dur">${mmss(it.dur)}</span><div class="rt-shade"></div></div><div class="rt-b" aria-hidden="true"><img alt="" decoding="async" draggable="false"><div class="rt-shade"></div></div>`;
      const imgs = a.querySelectorAll('img');
      F.whenPosters(() => imgs.forEach(im => { im.src = F.poster(it.d); }));
      ringEl.appendChild(a);
      return { it, a, shade: a.querySelector('.rt-f .rt-shade'), sh: -1, vid: null, ang: 0, row: 0 };
    });
    let shown = tiles, rows = 3, R = 600, step = 24, rot = 0, vel = 0, target = null, tilt = -4, hover = null, inView = false, playerOpen = false, raf = 0, last = 0;
    const playing = new Set();

    function layout() {
      const vw = innerWidth, cnt = shown.length;
      const small = vw < 560, tw = small ? 120 : Math.max(150, Math.min(200, vw * .13)), th = tw * 3 / 4, gap = tw * .1;
      rows = small && cnt > 24 ? 4 : cnt > 20 ? 3 : cnt > 8 ? 2 : 1;      // phones: more rows, so the ring is narrower and reads as round
      const n = Math.max(3, Math.ceil(cnt / rows));
      step = 360 / n;
      R = Math.max(tw * .9, (tw + gap) * n / (2 * Math.PI));
      tiles.forEach(t => { t.a.hidden = !shown.includes(t); });
      // each row spreads its own tiles over the full circle, so a row one tile short has no hole — just a hair more space
      const perRow = Array.from({ length: rows }, (_, r) => Math.max(3, Math.floor(cnt / rows) + (r < cnt % rows ? 1 : 0)));
      shown.forEach((t, i) => {
        const r = i % rows, c = Math.floor(i / rows), st = 360 / perRow[r];
        t.row = r; t.ang = c * st + (r % 2 ? st / 2 : 0);
        const y = (r - (rows - 1) / 2) * (th + gap * 1.3);
        t.a.style.width = tw + 'px'; t.a.style.height = th + 'px';
        t.a.style.transform = `translate3d(${-tw / 2}px, ${y - th / 2}px, 0) rotateY(${t.ang}deg) translateZ(${R.toFixed(1)}px)`;
        t.sh = -1;
      });
      grid.style.setProperty('--rh', Math.round(rows * (th + gap * 1.3) + 210) + 'px');
      rot = 0; vel = 0; target = null;
    }
    const wrap = x => ((x % 360) + 540) % 360 - 180;
    function setCap(t) {
      if (!t) return;
      cap.querySelector('b').textContent = label(t.it);
      cap.querySelector('span').textContent = t.it.name;
      cap.querySelector('i').textContent = t.it.gname + ' · ' + mmss(t.it.dur) + (t.it.close ? ' · + close-up' : '');
    }
    function play(t) {
      if (!t.vid) { t.vid = F.video(t.it.d, 'sm', ''); t.a.querySelector('.rt-f').insertBefore(t.vid, t.a.querySelector('.rt-dur')); t.vid.addEventListener('playing', () => t.vid.classList.add('on')); }
      F.play(t.vid, t.it.d.length % 7 / 7); playing.add(t);
    }
    function stopAll(keep) { for (const t of playing) if (!keep.has(t)) { F.pause(t.vid); t.vid.classList.remove('on'); playing.delete(t); } }

    function frame(now) {
      raf = 0;
      const dt = Math.min(50, now - (last || now)); last = now;
      if (target !== null) { const d = target - rot; rot += d * (1 - Math.exp(-dt / 140)); if (Math.abs(d) < .05) { rot = target; target = null; } }
      else if (!drag.on) {
        if (Math.abs(vel) > .002) { rot += vel * dt; vel *= Math.exp(-dt / 420); }
        else if (!hover && !reduceM) rot += dt * .0045 * Math.pow(Math.max(1, step / 14.4), .8);   // 4.5°/s for the full ring; fewer tiles → faster, so a tile still passes every few seconds
      }
      // lean with the page: the ring is seen a little from above as it scrolls up past the middle
      const b = grid.getBoundingClientRect(), k = (b.top + b.height / 2 - innerHeight / 2) / innerHeight;
      tilt = Math.max(-9, Math.min(7, -3 - k * 10));
      ringEl.style.transform = `translateZ(${(-R).toFixed(1)}px) rotateX(${tilt.toFixed(2)}deg) rotateY(${rot.toFixed(3)}deg)`;
      // shade the sides, find the tile facing us in each row
      const best = [];
      for (const t of shown) {
        const w = wrap(t.ang + rot), c = Math.cos(w * Math.PI / 180);
        const sh = c > 0 ? Math.round((1 - c) * 0.75 * 50) / 50 : 0;
        if (sh !== t.sh) { t.shade.style.opacity = sh; t.sh = sh; }
        if (!best[t.row] || Math.abs(w) < best[t.row][0]) best[t.row] = [Math.abs(w), t];
      }
      const front = new Set(best.filter(Boolean).map(x => x[1]));
      if (hover) front.add(hover);
      shown.forEach(t => t.a.classList.toggle('is-front', front.has(t) && t !== hover));
      if (!playerOpen) { front.forEach(play); stopAll(front); }
      setCap(hover || (best[Math.floor(rows / 2)] || best[0] || [])[1]);
      if (inView && !playerOpen && !document.hidden) raf = requestAnimationFrame(frame);
    }
    const kick = () => { if (!raf && inView && !playerOpen) { last = 0; raf = requestAnimationFrame(frame); } };

    // drag / swipe to spin, with a little inertia; a drag never opens a video
    const drag = { on: false, id: null, x0: 0, x: 0, t: 0, moved: false };
    const degPerPx = () => 180 / Math.max(500, R * 2.2);
    grid.addEventListener('pointerdown', e => {
      if (e.button !== 0 || e.target.closest('.ring-nav')) return;
      Object.assign(drag, { on: true, id: e.pointerId, x0: e.clientX, x: e.clientX, t: performance.now(), moved: false });
      vel = 0; target = null;
    });
    grid.addEventListener('pointermove', e => {
      if (!drag.on || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, now = performance.now();
      if (!drag.moved && Math.abs(e.clientX - drag.x0) > 6) { drag.moved = true; grid.classList.add('is-drag'); try { grid.setPointerCapture(e.pointerId); } catch (_) {} }
      if (drag.moved) { rot += dx * degPerPx(); vel = dx * degPerPx() / Math.max(8, now - drag.t); kick(); }
      drag.x = e.clientX; drag.t = now;
    });
    const endDrag = e => { if (!drag.on || e.pointerId !== drag.id) return; drag.on = false; grid.classList.remove('is-drag'); if (performance.now() - drag.t > 80) vel = 0; kick(); };
    grid.addEventListener('pointerup', endDrag); grid.addEventListener('pointercancel', endDrag);
    grid.addEventListener('click', e => {
      if (e.target.closest('.ring-prev')) { target = Math.round(rot / step) * step + step; return kick(); }
      if (e.target.closest('.ring-next')) { target = Math.round(rot / step) * step - step; return kick(); }
      const a = e.target.closest('.ring-tile'); if (!a) return;
      e.preventDefault();
      if (drag.moved) { drag.moved = false; return; }
      open(a.dataset.d, 'md', a);
    });
    grid.addEventListener('pointerover', e => { const a = e.target.closest('.ring-tile'); if (a && fine && !drag.on) { hover = shown.find(t => t.a === a) || null; kick(); } });
    grid.addEventListener('pointerout', e => { const a = e.target.closest('.ring-tile'); if (a && !a.contains(e.relatedTarget)) { hover = null; kick(); } });
    // keyboard: tabbing to a tile turns it to the front
    grid.addEventListener('focusin', e => {
      const t = shown.find(x => x.a === e.target); if (!t) return;
      target = rot + wrap(-t.ang - rot); kick();
    });

    new IntersectionObserver(es => {
      inView = es[0].isIntersecting;
      if (inView) kick(); else stopAll(new Set());
    }, { rootMargin: '100px' }).observe(grid);
    addEventListener('scroll', kick, { passive: true });
    addEventListener('resize', () => { layout(); kick(); });
    document.addEventListener('visibilitychange', kick);
    addEventListener('rondo-player-open', () => { playerOpen = true; stopAll(new Set()); });
    addEventListener('rondo-player-close', () => { playerOpen = false; kick(); });

    const groups = [['all', 'All', () => true], ...GROUPS.map(G => [G.k, G.name, it => it.g === G.k])];
    bar.innerHTML = groups.map(([k, l, f], i) => `<button class="chip-btn${i ? '' : ' is-on'}" data-k="${k}" type="button">${l} <span class="lib-n">${items.filter(f).length}</span></button>`).join('')
      + `<span class="lib-total">${items.length} videos · ${mmss(items.reduce((s, it) => s + it.dur, 0))} total</span>`;
    bar.addEventListener('click', e => {
      const b = e.target.closest('.chip-btn'); if (!b) return;
      const f = groups.find(g => g[0] === b.dataset.k)[2];
      bar.querySelectorAll('.chip-btn').forEach(x => x.classList.toggle('is-on', x === b));
      stopAll(new Set()); shown = tiles.filter(t => f(t.it)); layout(); kick();
    });
    layout();
  }

  // deep link
  const m = /^#v=([A-Za-z0-9_\/-]+)/.exec(location.hash);
  if (m) addEventListener('load', () => setTimeout(() => open(m[1]), 60));
})();
