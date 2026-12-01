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

  /* ---------- tasks ---------- */
  const TASKS = window.RONDO_TASKS;
  const grid = document.getElementById('task-grid');
  const SC = { household: 'Household', logistics: 'Logistics', laboratory: 'Laboratory' };
  const DY = { motion: 'Object motion', process: 'Process evolution', info: 'Info update' };
  const EM = { H: 'Dexterous hand', B: 'Bimanual' };
  const F = window.RondoFootage;
  const cards = TASKS.map((t, i) => {
    const el = document.createElement('article');
    el.className = 'task fade';
    const cv = document.createElement('canvas'); cv.width = 384; cv.height = 216;
    const d = F.dir(t), vid = F.has(d) ? F.video(d, 'sm', 'task-vid') : null;
    if (vid) { el.classList.add('has-vid'); el.tabIndex = 0; el.setAttribute('role', 'button'); el.setAttribute('aria-label', `Watch ${t.id}`);
      const m = document.createElement('div'); m.className = 'task-media'; m.append(vid);
      m.insertAdjacentHTML('beforeend', `<span class="task-play">${F.hasClose(d) ? 'scene + close-up' : 'watch'}</span>`); el.appendChild(m);
    } else el.appendChild(cv);
    el.insertAdjacentHTML('beforeend', `<div class="task-body">
      <div class="task-id"><span>${t.id}</span>${t.held ? '<span class="held">held-out</span>' : `<span>${SC[t.sc]}</span>`}</div>
      <div class="task-name">${t.name}</div>
      <div class="task-tags">${t.dyn.map(d => `<span class="tag dyn-${d}">${DY[d]}</span>`).join('')}${t.emb.map(e => `<span class="tag">${EM[e]}</span>`).join('')}</div></div>`);
    grid.appendChild(el);
    return { t, el, cv, vid, ctx: vid ? null : cv.getContext('2d'), v: i % R.VARIANTS, on: false };
  });
  const more = document.createElement('div');
  more.className = 'task task-more fade'; more.innerHTML = '+ 7 more held-out<br>compositional tasks';
  grid.appendChild(more);

  // clicking a card opens the shared player (js/library.js) on that task
  let playerOpen = false;
  addEventListener('rondo-player-open', () => { playerOpen = true; cards.forEach(c => c.vid && F.pause(c.vid)); lenis && lenis.stop(); });
  addEventListener('rondo-player-close', () => { playerOpen = false; lenis && lenis.start(); cards.forEach(c => c.vid && c.on && F.play(c.vid)); });
  const openTask = t => window.RondoPlayer && window.RondoPlayer.open(F.dir(t));
  grid.addEventListener('click', e => { const el = e.target.closest('.task.has-vid'); if (el) openTask(cards.find(c => c.el === el).t); });
  grid.addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; const el = e.target.closest('.task.has-vid'); if (el) { e.preventDefault(); openTask(cards.find(c => c.el === el).t); } });

  // filters
  const filters = { sc: 'all', dyn: 'all', emb: 'all' };
  const groups = [
    ['Scenario', 'sc', [['all', 'All'], ...Object.entries(SC)]],
    ['What changes', 'dyn', [['all', 'All'], ...Object.entries(DY)]],
    ['Embodiment', 'emb', [['all', 'All'], ...Object.entries(EM)]],
  ];
  const fEl = document.getElementById('filters');
  for (const [label, key, opts] of groups) {
    const g = document.createElement('div'); g.className = 'fgroup';
    g.innerHTML = `<span class="fgroup-k">${label}</span>` + opts.map(([v, l]) => `<button class="chip-btn${v === 'all' ? ' is-on' : ''}" data-k="${key}" data-v="${v}" type="button">${l}</button>`).join('');
    fEl.appendChild(g);
  }
  fEl.addEventListener('click', e => {
    const b = e.target.closest('.chip-btn'); if (!b) return;
    filters[b.dataset.k] = b.dataset.v;
    fEl.querySelectorAll(`[data-k="${b.dataset.k}"]`).forEach(x => x.classList.toggle('is-on', x === b));
    for (const c of cards) {
      const t = c.t;
      const ok = (filters.sc === 'all' || t.sc === filters.sc) && (filters.dyn === 'all' || t.dyn.includes(filters.dyn)) && (filters.emb === 'all' || t.emb.includes(filters.emb));
      c.el.classList.toggle('is-hidden', !ok);
    }
  });

  // fade-in + only animate cards on screen
  const cio = new IntersectionObserver(es => {
    for (const e of es) {
      e.target.classList.toggle('in', e.target.classList.contains('in') || e.isIntersecting);
      const c = cards.find(c => c.el === e.target); if (!c) continue;
      c.on = e.isIntersecting;
      if (c.vid) c.on && !playerOpen ? F.play(c.vid) : F.pause(c.vid);
    }
  }, { threshold: 0.05 });
  cards.forEach((c, i) => { c.el.style.transitionDelay = (i % 4) * 60 + 'ms'; cio.observe(c.el); });
  cio.observe(more);
  let fno = 0, lastScroll = -1e9;
  addEventListener('scroll', () => { lastScroll = performance.now(); }, { passive: true });
  const loop = now => {
    fno++;
    const t = now / 1000;
    // pause card animation while scrolling, and repaint each card at ~30 fps otherwise
    if (now - lastScroll < 160) { requestAnimationFrame(loop); return; }
    for (const [i, c] of cards.entries()) {
      if (!c.on || c.vid || c.el.classList.contains('is-hidden') || (i + fno) % 2) continue;
      const src = R.render(c.t.scene, c.v, t, 'g' + fno);
      c.ctx.clearRect(0, 0, 384, 216); c.ctx.drawImage(src, 0, 0, 384, 216);
    }
    requestAnimationFrame(loop);
  };
  // paint once so hidden cards are not blank, then animate
  for (const c of cards) if (c.ctx) c.ctx.drawImage(R.render(c.t.scene, c.v, 1.5, 'init'), 0, 0, 384, 216);
  requestAnimationFrame(loop);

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
    const replay = () => { tStart = isStatic ? -1 : performance.now(); hit = false; stageEl.classList.remove('hit'); kick(); };
    const isStatic = reduce;
    if (isStatic) merge.classList.add('static');

    function show(i) {
      cur = i; const k = COMPS[i];
      tabs.querySelectorAll('button').forEach((b, j) => b.classList.toggle('is-on', j === i));
      for (const [key, el] of [['a', A], ['b', B], ['c', C]]) {
        const t = byId(k[key]), scr = el.querySelector('.cl-screen'), old = scr.querySelector('video');
        const v = F.video(k[key], key === 'c' ? (M[k.c] && M[k.c].hd ? 'hd' : 'md') : 'md', '');   // C fills the stage: native-resolution encode
        old ? old.replaceWith(v) : scr.append(v);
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
  board.innerHTML = window.RONDO_BASELINES.map(g =>
    `<tr class="group"><td colspan="5">${g.group}</td></tr>` +
    g.rows.map(r => `<tr><td>${r.name}</td><td class="fam">${r.fam}</td><td class="num">—</td><td class="num">—</td><td><div class="bar" data-dots data-dots-k="1" data-dots-pitch="5" data-dots-origin="left" title="not yet measured"></div></td></tr>`).join('')
  ).join('');
  document.getElementById('tabs').addEventListener('click', e => {
    const b = e.target.closest('.tab'); if (!b) return;
    document.querySelectorAll('.tab').forEach(x => x.classList.toggle('is-on', x === b));
    board.animate([{ opacity: .3 }, { opacity: 1 }], { duration: 400, easing: 'ease' });
  });
})();
