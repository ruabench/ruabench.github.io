/* RUABench — 02 tasks as three stacks (macOS Dock "Stacks"): single-arm · dexterous hand · bimanual.
   Closed, each embodiment is a small pile of its rollout stills. Clicking a pile deals its cards out of the
   pile into a grid (FLIP: every tile starts on the pile, rotated like its card, and springs to its slot);
   Back gathers them into the pile again. A tile previews on hover and opens the shared player, which grows
   out of the tile and goes back into it (genie, js/library.js). */
(() => {
  'use strict';
  const root = document.getElementById('gal'); if (!root) return;
  const F = window.RondoFootage, TASKS = window.RONDO_TASKS || [], HAND = window.RONDO_HAND || [];
  const hover = matchMedia('(hover: hover)').matches, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ROT = [-7, 4, -2, 0];                                // card tilt in the pile, bottom → top

  const SETS = [
    { k: 'arm', name: 'Single-arm', sub: 'Franka · parallel gripper', items: TASKS.filter(t => F.has(F.dir(t))).map(t => ({ id: t.id, name: t.name, held: !!t.held,
      poster: F.poster(F.dir(t)), prev: F.src(F.dir(t), 'sm'), open: el => window.RondoPlayer && window.RondoPlayer.open(F.dir(t), 'md', el) })) },
    { k: 'hand', name: 'Dexterous hand', sub: 'Sharpa Wave01 hand', items: HAND.map(h => ({ id: h.id, name: h.name, poster: `media/embod/hand-${h.id}.jpg`, prev: `media/embod/hand-${h.id}.mp4`,
      open: el => window.RondoPlayer && window.RondoPlayer.openItem({ id: h.id, name: h.name, meta: `Expert rollout · ${h.robot}`, src: `media/embod/hand-${h.id}-md.mp4`, poster: `media/embod/hand-${h.id}.jpg` }, el) })) },
    { k: 'bi', name: 'Bimanual', sub: 'Recording', items: [] },
  ];

  root.innerHTML = `<div class="stacks"></div>
    <div class="deal" hidden><div class="deal-bar"><button type="button" class="deal-back"><span aria-hidden="true">‹</span> All embodiments</button>
      <div class="deal-title"><b></b><span></span></div></div><div class="deal-grid"></div></div>`;
  const stacksEl = root.querySelector('.stacks'), deal = root.querySelector('.deal'), grid = root.querySelector('.deal-grid');

  /* ---------- the three piles ---------- */
  SETS.forEach(S => {
    const b = document.createElement(S.items.length ? 'button' : 'div');
    b.className = 'stack' + (S.items.length ? '' : ' stack--soon'); if (S.items.length) { b.type = 'button'; b.setAttribute('aria-label', `${S.name}: ${S.items.length} tasks. Open.`); }
    const top = S.items.slice(0, 4).reverse();               // last appended = top of the pile
    const cards = (top.length ? top : [0, 0, 0, 0]).map((it, i) => `<span class="pc" style="--r:${ROT[i + 4 - Math.max(top.length, 4)]}deg;--j:${i}">${it ? `<img alt="" src="${it.poster}" loading="lazy" decoding="async">` : ''}</span>`).join('');
    b.innerHTML = `<span class="pile">${cards}${S.items.length ? '' : '<span class="pile-rec"><i></i>Recording</span>'}</span>
      <span class="stack-name">${S.name}</span><span class="stack-n">${S.items.length ? S.items.length + ' tasks' : 'coming soon'}</span>`;
    if (S.items.length) b.addEventListener('click', () => open(S, b));
    stacksEl.appendChild(b); S.el = b;
  });

  /* ---------- a tile in the dealt grid ---------- */
  function tile(it) {
    const a = document.createElement('button');
    a.type = 'button'; a.className = 'gt';
    a.setAttribute('aria-label', `${it.name || it.id}. Watch the rollout.`);
    a.innerHTML = `<span class="gt-in"><img alt="" decoding="async"><span class="gt-cap"><b></b><i>${it.held ? 'held-out · ' : ''}${it.id}</i></span></span>`;
    a.querySelector('img').src = it.poster; a.querySelector('b').textContent = it.name || it.id;
    let v = null;
    if (hover) {
      a.addEventListener('pointerenter', () => {
        if (!root.classList.contains('is-open')) return;
        if (!v) { v = document.createElement('video'); v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('muted', ''); v.src = it.prev; a.firstChild.insertBefore(v, a.querySelector('.gt-cap')); }
        v.play().catch(() => {}); a.classList.add('is-live');
      });
      a.addEventListener('pointerleave', () => { if (v) v.pause(); a.classList.remove('is-live'); });
    }
    a.addEventListener('click', () => { if (v) v.pause(); a.classList.remove('is-live'); it.open(a); });
    return a;
  }

  /* ---------- deal out / gather in ---------- */
  let cur = null, busy = false;
  const pileOf = S => S.el.querySelector('.pile');
  const colsFor = n => n <= 5 ? n : n <= 12 ? 6 : 8;
  // transform that puts a tile exactly over the pile's top card
  function onPile(tileR, pileR, i, n) {
    const s = pileR.width / tileR.width, k = Math.min(n - 1 - i, 3);   // the first few tiles are the visible top cards
    const dx = pileR.left + pileR.width / 2 - (tileR.left + tileR.width / 2), dy = pileR.top + pileR.height / 2 - (tileR.top + tileR.height / 2);
    return `translate(${dx}px, ${dy}px) scale(${s}) rotate(${i < 4 ? ROT[3 - i] : 0}deg)`;
  }
  function open(S) {
    if (busy || cur) return; busy = true; cur = S;
    const pileR = pileOf(S).getBoundingClientRect();
    grid.innerHTML = ''; grid.style.setProperty('--cols', colsFor(S.items.length));
    const tiles = S.items.map(tile); tiles.forEach(t => grid.appendChild(t));
    deal.querySelector('.deal-title b').textContent = S.name;
    deal.querySelector('.deal-title span').textContent = `${S.items.length} tasks · ${S.sub}`;
    deal.hidden = false; root.classList.add('is-open'); S.el.classList.add('is-src');
    const n = tiles.length;
    tiles.forEach((t, i) => { const r = t.getBoundingClientRect(); t.style.transition = 'none'; t.style.transform = onPile(r, pileR, i, n); t.style.opacity = i < 4 ? 1 : 0; t.style.zIndex = n - i; });
    grid.offsetWidth;                                         // commit the start state
    tiles.forEach((t, i) => {
      const d = reduce ? 0 : Math.min(i, 24) * 18;
      t.style.transition = reduce ? 'none' : `transform .78s cubic-bezier(.25,1.18,.4,1) ${d}ms, opacity .3s ease ${d}ms`;
      t.style.transform = ''; t.style.opacity = '';
    });
    setTimeout(() => { tiles.forEach(t => { t.style.transition = ''; t.style.zIndex = ''; }); busy = false; deal.querySelector('.deal-back').focus({ preventScroll: true }); }, reduce ? 0 : 780 + Math.min(n, 24) * 18);
  }
  function close() {
    if (busy || !cur) return; busy = true; const S = cur;
    const tiles = [...grid.children], n = tiles.length;
    // the pile sits under the grid while open; measure it there
    const pileR = pileOf(S).getBoundingClientRect();
    tiles.forEach((t, i) => {
      const r = t.getBoundingClientRect(), d = reduce ? 0 : Math.min(n - 1 - i, 24) * 12;
      t.style.zIndex = n - i;
      t.style.transition = reduce ? 'none' : `transform .55s cubic-bezier(.5,0,.2,1) ${d}ms, opacity .25s ease ${d + 300}ms`;
      t.style.transform = onPile(r, pileR, i, n); if (i >= 4) t.style.opacity = 0;
    });
    root.classList.add('is-closing');
    setTimeout(() => {
      root.classList.remove('is-open', 'is-closing'); S.el.classList.remove('is-src');
      deal.hidden = true; grid.innerHTML = ''; cur = null; busy = false; S.el.focus({ preventScroll: true });
    }, reduce ? 0 : 560 + Math.min(n, 24) * 12);
  }
  deal.querySelector('.deal-back').addEventListener('click', close);
  addEventListener('keydown', e => { if (e.key === 'Escape' && cur && !document.querySelector('dialog.pl[open]')) close(); });
})();
