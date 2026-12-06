/* RUABench — 02 tasks as four stacks (macOS Dock "Stacks"), one per embodiment, following the official
   grouped task list (window.RONDO_GROUPS: order, numbering, names). Closed, each embodiment is a small pile of
   its rollout stills. Clicking a pile deals its cards out of the pile into a grid (FLIP: every tile starts on
   the pile, rotated like its card, and springs to its slot); Back gathers them into the pile again. A tile with
   footage previews on hover and opens the shared player (genie, js/library.js); a task without published
   footage is a "Recording" card. */
(() => {
  'use strict';
  const root = document.getElementById('gal'); if (!root) return;
  const GROUPS = window.RONDO_GROUPS || [];
  const hover = matchMedia('(hover: hover)').matches, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ROT = [-7, 4, -2, 0];                                // card tilt in the pile, bottom → top
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  const SETS = GROUPS.map(G => {
    const items = G.secs.flatMap(s => s.items.map(it => {
      const base = `media/${G.dir}${it.id}`, q = window.RondoFootage ? window.RondoFootage.ver(`${G.dir}${it.id}`) : '';
      return { ...it, sec: s.name, poster: it.v ? `${base}/poster.jpg${q}` : '', prev: `${base}/sm.mp4${q}`,
        open: el => window.RondoPlayer && (window.RondoPlayer.open(`${G.dir}${it.id}`, 'md', el) || window.RondoPlayer.openItem({ id: `${it.no} · ${it.id}`, name: it.name, meta: `Expert rollout · ${G.name}`, src: `${base}/md.mp4${q}`, poster: `${base}/poster.jpg${q}` }, el)) };
    }));
    return { ...G, items, nv: items.filter(i => i.v).length };
  });

  root.innerHTML = `<div class="stacks"></div>
    <div class="deal" hidden><div class="deal-bar"><button type="button" class="deal-back"><span aria-hidden="true">‹</span> All embodiments</button>
      <div class="deal-title"><b></b><span></span></div></div><div class="deal-grid"></div></div>`;
  const stacksEl = root.querySelector('.stacks'), deal = root.querySelector('.deal'), grid = root.querySelector('.deal-grid');

  /* ---------- the four piles ---------- */
  SETS.forEach(S => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'stack' + (S.nv ? '' : ' stack--soon');
    b.setAttribute('aria-label', `${S.name}: ${S.items.length} tasks. Open.`);
    const top = S.items.filter(i => i.v).slice(0, 4).reverse();          // last appended = top of the pile
    const cards = [0, 1, 2, 3].map(i => { const it = top[i - (4 - top.length)];
      return `<span class="pc" style="--r:${ROT[i]}deg;--j:${i}">${it ? `<img alt="" src="${it.poster}" loading="lazy" decoding="async">` : ''}</span>`; }).join('');
    b.innerHTML = `<span class="pile">${cards}${S.nv ? '' : '<span class="pile-rec"><i></i>Recording</span>'}</span>
      <span class="stack-name">${esc(S.name)}</span><span class="stack-n">${S.items.length} tasks</span>`;
    b.addEventListener('click', () => open(S));
    stacksEl.appendChild(b); S.el = b;
  });

  /* ---------- a tile in the dealt grid ---------- */
  function tile(it) {
    const a = document.createElement(it.v ? 'button' : 'div');
    a.className = 'gt' + (it.v ? '' : ' gt--rec');
    const cap = `<span class="gt-cap"><b>${esc(it.name)}</b><i>${esc(it.no)} · ${esc(it.id)}</i></span>`;
    if (!it.v) {
      a.innerHTML = `<span class="gt-in"><span class="gt-rec"><i></i>Recording</span>${cap}</span>`;
      return a;
    }
    a.type = 'button';
    a.setAttribute('aria-label', `${it.no} ${it.id}: ${it.name}. Watch the rollout.`);
    a.innerHTML = `<span class="gt-in"><img alt="" decoding="async" src="${it.poster}">${cap}</span>`;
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
  const colsFor = n => n <= 5 ? n : n <= 12 ? 5 : 8;
  // transform that puts a tile exactly over the pile's top card
  function onPile(tileR, pileR, i) {
    const s = pileR.width / tileR.width;
    const dx = pileR.left + pileR.width / 2 - (tileR.left + tileR.width / 2), dy = pileR.top + pileR.height / 2 - (tileR.top + tileR.height / 2);
    return `translate(${dx}px, ${dy}px) scale(${s}) rotate(${i < 4 ? ROT[3 - i] : 0}deg)`;
  }
  function open(S) {
    if (busy || cur) return; busy = true; cur = S;
    const pileR = pileOf(S).getBoundingClientRect();
    grid.innerHTML = ''; grid.style.setProperty('--cols', colsFor(S.items.length));
    const tiles = []; let sec;
    S.items.forEach(it => {
      if (S.secs.length > 1 && it.sec !== sec) { sec = it.sec; const h = document.createElement('div'); h.className = 'deal-sec'; h.textContent = sec; grid.appendChild(h); }
      const t = tile(it); tiles.push(t); grid.appendChild(t);
    });
    deal.querySelector('.deal-title b').textContent = S.name;
    deal.querySelector('.deal-title span').textContent = `${S.items.length} tasks`;
    deal.hidden = false; root.classList.add('is-open'); S.el.classList.add('is-src');
    const n = tiles.length;
    tiles.forEach((t, i) => { const r = t.getBoundingClientRect(); t.style.transition = 'none'; t.style.transform = onPile(r, pileR, i); t.style.opacity = i < 4 ? 1 : 0; t.style.zIndex = n - i; });
    grid.offsetWidth;                                         // commit the start state
    tiles.forEach((t, i) => {
      const d = reduce ? 0 : Math.min(i, 24) * 18;
      t.style.transition = reduce ? 'none' : `transform .78s cubic-bezier(.25,1.18,.4,1) ${d}ms, opacity .3s ease ${d}ms`;
      t.style.transform = ''; t.style.opacity = '';
    });
    setTimeout(() => { tiles.forEach(t => { t.style.transition = ''; t.style.zIndex = ''; }); busy = false; deal.querySelector('.deal-back').focus({ preventScroll: true }); }, reduce ? 0 : 780 + Math.min(n, 24) * 18);
  }
  /* Gather (macOS Stacks closing): only the first four cards — the ones that form the pile — travel back;
     every other card shrinks a little where it is and fades out row by row, so nothing crosses the screen.
     If the visitor has scrolled down the grid, the page first glides back so the pile is in view. */
  function close() {
    if (busy || !cur) return; busy = true; const S = cur;
    const top = root.getBoundingClientRect().top, navH = 90;
    const needScroll = !reduce && (top < navH - 4 || top > innerHeight * .4);
    if (needScroll) scrollTo({ top: scrollY + top - navH - 30, behavior: 'smooth' });
    setTimeout(() => gather(S), needScroll ? 420 : 0);
  }
  function gather(S) {
    const tiles = [...grid.querySelectorAll('.gt')], n = tiles.length;
    const pileR = pileOf(S).getBoundingClientRect();        // the pile sits under the grid while open
    const rows = new Map(); tiles.forEach(t => { const y = Math.round(t.getBoundingClientRect().top); rows.set(y, rows.size); });
    const HOME = Math.min(12, n), STEP = 35, FLY = reduce ? 0 : 520, LAST_FLY = (HOME - 1) * STEP;
    tiles.forEach((t, i) => {
      const r = t.getBoundingClientRect();
      if (i < HOME) {                                         // the first twelve fly home, deepest first; the top four
        const d = reduce ? 0 : (HOME - 1 - i) * STEP + 60;    // land last and form the pile, the others fade as they land
        t.style.zIndex = 50 - i;
        t.style.transition = reduce ? 'none' : `transform ${FLY}ms cubic-bezier(.45,0,.15,1) ${d}ms` + (i < 4 ? '' : `, opacity .2s ease ${d + FLY - 160}ms`);
        t.style.transform = onPile(r, pileR, i);
        if (i >= 4) t.style.opacity = 0;
      } else {                                                // the rest: settle and fade in place, row by row
        const d = reduce ? 0 : Math.min(rows.get(Math.round(r.top)), 6) * 28;
        t.style.transition = reduce ? 'none' : `transform .3s ease ${d}ms, opacity .22s ease ${d}ms`;
        t.style.transform = 'scale(.94)'; t.style.opacity = 0;
      }
    });
    root.classList.add('is-closing');
    setTimeout(() => {
      root.classList.remove('is-open', 'is-closing'); S.el.classList.remove('is-src');
      deal.hidden = true; grid.innerHTML = ''; cur = null; busy = false; S.el.focus({ preventScroll: true });
    }, reduce ? 0 : FLY + LAST_FLY + 80);
  }
  deal.querySelector('.deal-back').addEventListener('click', close);
  addEventListener('keydown', e => { if (e.key === 'Escape' && cur && !document.querySelector('dialog.pl[open]')) close(); });
})();
