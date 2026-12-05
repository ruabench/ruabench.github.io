/* Rondo preview — smooth scroll, reveals, stats, task gallery, results board. */
(() => {
  'use strict';
  const R = window.RondoScenes;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (window.Lenis && !reduce) {
    lenis = new window.Lenis({ duration: 1.15, smoothWheel: true });
    const tick = t => { lenis.raf(t); requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
      const id = a.getAttribute('href'); const el = id.length > 1 && document.querySelector(id);
      if (el) { e.preventDefault(); lenis.scrollTo(el, { offset: -10 }); }
    }));
  }

  // debug: ?solo=timing shows only that section (headless screenshots cannot capture scrolled frames here)
  const solo = new URLSearchParams(location.search).get('solo');
  if (new URLSearchParams(location.search).has('static')) document.documentElement.classList.add('static');
  if (solo) {
    document.querySelector('.intro').style.display = 'none';
    document.querySelectorAll('main > section').forEach(s => { if (s.id !== solo) s.style.display = 'none'; });
  }

  /* ---------- nav ---------- */
  const nav = document.getElementById('nav');
  const onScroll = () => nav.classList.toggle('is-solid', window.scrollY > window.innerHeight * 0.8);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- reveals ---------- */
  const io = new IntersectionObserver(es => {
    for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }, { threshold: 0.18, rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.reveal').forEach(el => {
    el.querySelectorAll('.line').forEach((l, i) => l.style.setProperty('--i', i));
    io.observe(el);
  });

  /* ---------- stats count-up ---------- */
  const stats = document.querySelector('.stats');
  new IntersectionObserver((es, o) => {
    if (!es[0].isIntersecting) return; o.disconnect();
    stats.querySelectorAll('.n').forEach((n, i) => {
      const to = +n.dataset.count, t0 = performance.now() + i * 90, dur = 1100;
      const step = now => { const p = R.clamp((now - t0) / dur, 0, 1); n.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  }, { threshold: 0.4 }).observe(stats);

  /* ---------- tasks: see js/gallery.js ---------- */
  const F = window.RondoFootage;
  addEventListener('rondo-player-open', () => { lenis && lenis.stop(); });
  addEventListener('rondo-player-close', () => { lenis && lenis.start(); });

  /* ---------- composition: A and B fly in, collide, and C tears open from the seam ---------- */
  const merge = document.getElementById('merge');
  if (merge) {
    const byId = id => window.RONDO_TASKS.find(t => t.id === id) || { id, name: '' };
    const COMPS = (window.RONDO_COMPOSE || []).filter(k => [k.a, k.b, k.c].every(F.has));
    const q = sel => merge.querySelector(sel);
    const M = window.RONDO_MEDIA || {};
    const tabs = q('.merge-tabs'), stageEl = q('.clash-stage'), A = q('.cl-a'), B = q('.cl-b'), C = q('.cl-c'), plus = q('.cl-plus');
    const overKids = [...q('.cl-over').children], chipsEl = q('.cl-chips');
    const clamp01 = x => Math.max(0, Math.min(1, x)), sm = x => x * x * (3 - 2 * x);
    const HIT = .40, OPEN = .16;                       // impact at 40 % of the scroll, C fully open 16 % later
    let cur = 0, inView = false, hit = false, raf2 = 0, vert = false, W = 0, H = 0;
    // time-driven, not scroll-driven: once the stage is a third on screen the whole collision plays by itself
    const DUR = 2600; let tStart = -1;
    let waitT = 0;
    const go = () => { tStart = isStatic ? -1 : performance.now(); hit = false; stageEl.classList.remove('hit'); kick(); };
    const replay = () => {
      clearTimeout(waitT); tStart = -1; hit = false; stageEl.classList.remove('hit'); frameM();
      const vs = Object.values(VIDS[cur]); if (vs.every(ready) || isStatic) { go(); return; }
      merge.classList.add('loading');
      const t0 = performance.now();
      const poll = () => { if (vs.every(ready) || performance.now() - t0 > 2500) { merge.classList.remove('loading'); vs.forEach(v => { try { v.currentTime = 0; } catch (e) {} }); go(); } else waitT = setTimeout(poll, 80); };
      poll();
    };
    const isStatic = reduce;
    if (isStatic) merge.classList.add('static');

    // One set of <video> per held-out task, created once and kept: switching tabs swaps elements instead of
    // starting new downloads. Clips are short light encodes (media/<T>/cmp.mp4, 20 s; C 1280w, A/B 640w).
    const VIDS = COMPS.map(k => ({ a: F.video(k.a, 'cmp', ''), b: F.video(k.b, 'cmp', ''), c: F.video(k.c, 'cmp', '') }));
    const warm = v => { if (!v.getAttribute('src')) { v.preload = 'auto'; v.src = v.dataset.src; v.load(); } if (!v.poster) v.poster = v.dataset.poster; };
    let warmed = false;
    const warmAll = () => {                          // current task first, the others right after it
      if (warmed) return; warmed = true;
      const order = [cur, ...COMPS.map((_, i) => i).filter(i => i !== cur)];
      order.forEach((i, n) => setTimeout(() => Object.values(VIDS[i]).forEach(warm), n * 700));
    };
    const ready = v => v.readyState >= 3;
    function show(i) {
      cur = i; const k = COMPS[i];
      tabs.querySelectorAll('button').forEach((b, j) => b.classList.toggle('is-on', j === i));
      for (const [key, el] of [['a', A], ['b', B], ['c', C]]) {
        const t = byId(k[key]), scr = el.querySelector('.cl-screen'), old = scr.querySelector('video');
        const v = VIDS[i][key]; warm(v);
        if (old !== v) { if (old) { F.pause(old); old.replaceWith(v); } else scr.append(v); }
        try { v.currentTime = 0; } catch (e) { /* not loaded yet */ }
        el.querySelector('.cl-id').textContent = t.id;
        el.querySelector('.cl-name').textContent = t.name;
      }
      q('.cl-sa').textContent = k.sa; q('.cl-sb').textContent = k.sb;
      chipsEl.innerHTML = k.carry.split(' · ').map(c => `<span class="cl-chip">${c}</span>`).join('');
      if (inView) merge.querySelectorAll('video').forEach(v => F.play(v));
      frameM();
    }
    function measureM() {
      const r = stageEl.getBoundingClientRect(); W = r.width; H = r.height;
      vert = W < H * 1.05;                            // portrait phones: A comes from the top, B from the bottom
      C.classList.toggle('is-vert', vert);
      // each card is 4:3; side by side they fill ~92 % of the stage width at the moment they touch
      let cw = vert ? Math.min(W * .92, (H * .47) * 4 / 3) : Math.min(W * .46, H * .86 * 4 / 3), ch = cw * 3 / 4;
      for (const el of [A, B]) { el.style.width = cw + 'px'; el.style.height = ch + 'px'; }
      return { cw, ch };
    }
    let dims = { cw: 0, ch: 0 };
    function frameM() {
      raf2 = 0;
      const p = isStatic ? 1 : tStart < 0 ? 0 : clamp01((performance.now() - tStart) / DUR);
      const { cw, ch } = dims;
      // approach: accelerating (ease-in), tilted and small at first, square and full size on contact
      const a = clamp01(p / HIT), e = Math.pow(a, 1.5);
      const sc = .8 + .2 * e, rot = (1 - e) * 3;
      const far = vert ? H * .5 + ch * .05 : W * .5 + cw * .12;       // start at the stage edges, partly cut off
      const near = vert ? ch / 2 : cw / 2;                          // touching at the centre line
      const d = far + (near - far) * e;
      // after impact the two cards are pushed apart by the opening seam and fade
      const o = clamp01((p - HIT) / OPEN), oe = sm(o);
      const push = oe * (vert ? ch * .15 : cw * .15), fade = 1 - oe;
      const cx = W / 2 - cw / 2, cy = H / 2 - ch / 2;
      const pos = (sgn) => vert ? [cx, cy + sgn * (d + push)] : [cx + sgn * (d + push), cy];
      const [ax, ay] = pos(-1), [bx, by] = pos(1);
      A.style.transform = `translate3d(${ax.toFixed(1)}px, ${ay.toFixed(1)}px, 0) rotate(${(-rot).toFixed(2)}deg) scale(${sc.toFixed(4)})`;
      B.style.transform = `translate3d(${bx.toFixed(1)}px, ${by.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
      A.style.opacity = B.style.opacity = fade.toFixed(3);
      // a quiet "+" between them, gone on contact
      plus.style.opacity = (a < 1 ? .7 * clamp01((a - .35) / .4) : 0).toFixed(3);
      plus.style.transform = `translate(-50%, -54%) scale(${(.7 + .3 * e).toFixed(3)})`;
      // C opens from the seam
      const g = (1 - oe) * 50;
      C.style.visibility = o > 0 ? 'visible' : 'hidden';
      C.style.clipPath = vert ? `inset(${g.toFixed(2)}% 0 ${g.toFixed(2)}% 0 round 16px)` : `inset(0 ${g.toFixed(2)}% 0 ${g.toFixed(2)}% round 16px)`;
      // a soft flash + ring when they meet (scrolling down)
      if (!hit && a >= 1 && !isStatic) { hit = true; stageEl.classList.remove('hit'); void stageEl.offsetWidth; stageEl.classList.add('hit'); }
      if (hit && a < .97) { hit = false; stageEl.classList.remove('hit'); }
      // then the caption, the two steps, and the carried state, one after another
      const t = (p - HIT - OPEN * .6) / (1 - HIT - OPEN * .6);
      overKids.forEach((el, i) => el.classList.toggle('is-in', isStatic || t > i * .1));
      chipsEl.querySelectorAll('.cl-chip').forEach((el, i) => el.classList.toggle('is-in', isStatic || t > .32 + i * .09));
      merge.classList.toggle('done', p >= 1);
      if (tStart >= 0 && p < 1) kick();
    }
    const kick = () => { if (!raf2 && inView) raf2 = requestAnimationFrame(frameM); };
    if (COMPS.length) {
      tabs.innerHTML = COMPS.map(k => `<button class="chip-btn" type="button">${k.c}</button>`).join('');
      tabs.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { show([...tabs.children].indexOf(b)); replay(); } });
      q('.clash-replay').addEventListener('click', replay);
      dims = measureM();
      show(0);
      // start fetching well before the section arrives
      new IntersectionObserver(es => { if (es[0].isIntersecting) warmAll(); }, { rootMargin: '150% 0px' }).observe(merge);
      new IntersectionObserver(es => {
        const e = es[0]; inView = e.isIntersecting;
        merge.querySelectorAll('video').forEach(v => inView ? F.play(v) : F.pause(v));
        if (inView) { dims = measureM(); kick(); }
        if (e.intersectionRatio >= .33 && tStart < 0) replay();           // arrive → it plays
        if (!e.isIntersecting && !isStatic) { tStart = -1; frameM(); }     // leave → reset, so it plays again next time
      }, { threshold: [0, .33] }).observe(merge);
      addEventListener('resize', () => { dims = measureM(); kick(); });
    } else merge.classList.add('is-empty');
  }

  /* ---------- results ---------- */
  const board = document.getElementById('board');
  if (board) {   // 12-05: the table moved to leaderboard/; keep this only if the markup comes back
  board.innerHTML = window.RONDO_BASELINES.map(g =>
    `<tr class="group"><td colspan="5">${g.group}</td></tr>` +
    g.rows.map(r => `<tr><td>${r.name}</td><td class="fam">${r.fam}</td><td class="num">—</td><td class="num">—</td><td><div class="bar" data-dots data-dots-k="1" data-dots-pitch="5" data-dots-origin="left" title="not yet measured"></div></td></tr>`).join('')
  ).join('');
  document.getElementById('tabs').addEventListener('click', e => {
    const b = e.target.closest('.tab'); if (!b) return;
    document.querySelectorAll('.tab').forEach(x => x.classList.toggle('is-on', x === b));
    board.animate([{ opacity: .3 }, { opacity: 1 }], { duration: 400, easing: 'ease' });
  });
  }
})();
