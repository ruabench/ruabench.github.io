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

  // lightbox: scene camera (and close-up when there is one), larger encode
  const lb = document.createElement('dialog'); lb.className = 'lb';
  lb.innerHTML = `<button class="lb-x" type="button" aria-label="Close">×</button><div class="lb-head"></div><div class="lb-vids"></div>`;
  document.body.appendChild(lb);
  const lbVid = (d, k, cap) => { const f = document.createElement('figure'); const v = F.video(d, k, ''); v.preload = 'auto';
    f.append(v); f.insertAdjacentHTML('beforeend', `<figcaption>${cap}</figcaption>`); return f; };
  function openTask(t) {
    const d = F.dir(t);
    lb.querySelector('.lb-head').innerHTML = `<span class="lb-id">${t.id}${t.held ? ' · held-out' : ''}</span><span class="lb-name">${t.name}</span>`;
    const box = lb.querySelector('.lb-vids'); box.innerHTML = '';
    box.append(lbVid(d, 'md', 'Scene camera'));
    if (F.hasClose(d)) box.append(lbVid(d, 'close', 'Close-up'));
    box.classList.toggle('two', F.hasClose(d));
    cards.forEach(c => c.vid && F.pause(c.vid));
    lb.showModal(); lenis && lenis.stop();
    box.querySelectorAll('video').forEach(v => F.play(v));
  }
  lb.addEventListener('close', () => { lb.querySelectorAll('video').forEach(v => { v.pause(); v.removeAttribute('src'); v.load(); }); lenis && lenis.start();
    cards.forEach(c => c.vid && c.on && F.play(c.vid)); });
  lb.addEventListener('click', e => { if (e.target === lb || e.target.closest('.lb-x')) lb.close(); });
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
      if (c.vid) c.on && !lb.open ? F.play(c.vid) : F.pause(c.vid);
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

  /* ---------- composition: training task A + training task B → held-out task C ---------- */
  const merge = document.getElementById('merge');
  if (merge) {
    const byId = id => window.RONDO_TASKS.find(t => t.id === id) || { id, name: '' };
    const COMPS = (window.RONDO_COMPOSE || []).filter(k => [k.a, k.b, k.c].every(F.has));
    const tabs = merge.querySelector('.merge-tabs'), slots = { a: merge.querySelector('.m-a'), b: merge.querySelector('.m-b'), c: merge.querySelector('.m-c') };
    let cur = 0, mOn = false;
    function show(i) {
      cur = i; const k = COMPS[i];
      tabs.querySelectorAll('button').forEach((b, j) => b.classList.toggle('is-on', j === i));
      for (const key of ['a', 'b', 'c']) {
        const t = byId(k[key]), slot = slots[key], old = slot.querySelector('video');
        const v = F.video(k[key], key === 'c' ? 'md' : 'sm', '');
        old ? old.replaceWith(v) : slot.querySelector('.m-screen').prepend(v);
        slot.querySelector('.m-id').textContent = t.id;
        slot.querySelector('.m-name').textContent = t.name;
      }
      merge.querySelector('.m-sa').textContent = k.sa; merge.querySelector('.m-sb').textContent = k.sb;
      merge.querySelector('.m-carry-v').innerHTML = k.carry;
      if (mOn) merge.querySelectorAll('video').forEach(v => F.play(v));
    }
    if (COMPS.length) {
      tabs.innerHTML = COMPS.map((k, i) => `<button class="chip-btn" type="button">${k.c}</button>`).join('');
      tabs.addEventListener('click', e => { const b = e.target.closest('button'); if (b) show([...tabs.children].indexOf(b)); });
      show(0);
      new IntersectionObserver(es => { mOn = es[0].isIntersecting; merge.querySelectorAll('video').forEach(v => mOn ? F.play(v) : F.pause(v)); }, { threshold: .25 }).observe(merge);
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
