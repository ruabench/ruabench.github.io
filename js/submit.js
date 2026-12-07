/* 05 Submit — one-click submission (preview: nothing is uploaded yet).
   All drawing goes through render(); window.SubmitDemo lets a recorder drive hover/press states frame by frame. */
(() => {
  'use strict';
  const root = document.getElementById('sub');
  if (!root) return;
  const $ = id => document.getElementById(id);
  const G = window.RONDO_GROUPS || [];
  const EMB = [
    { k: 'arm-grip', name: '1× Gripper', sub: 'Franka · Panda' },
    { k: 'bi-grip', name: '2× Gripper', sub: 'bimanual' },
    { k: 'arm-hand', name: '1× Hand', sub: 'FR3 · dexterous' },
    { k: 'bi-hand', name: '2× Hand', sub: 'bimanual' },
  ];
  const CLK = [
    { k: 'offline', name: 'Offline', rho: 'ρ = 0' },
    { k: 'slow', name: 'Online-slow', rho: 'ρ = 1/8' },
    { k: 'medium', name: 'Online-medium', rho: 'ρ = 1/4' },
    { k: 'rt', name: 'Real-time', rho: 'ρ = 1' },
  ];
  const count = k => { const g = G.find(x => x.k === k); let n = 0; if (g) g.secs.forEach(s => (n += s.items.length)); return n || 0; };
  const S = { name: '', repo: '', emb: 'arm-grip', clocks: new Set(['offline', 'rt']), sent: false, focus: '', hover: '', press: '' };

  $('sub-emb').innerHTML = EMB.map(e => `<button type="button" data-k="${e.k}">${e.name}<small>${e.sub}</small></button>`).join('');
  $('sub-clk').innerHTML = CLK.map(c => `<button type="button" data-k="${c.k}">${c.name}<small>${c.rho}</small></button>`).join('');

  function render() {
    const nm = $('sub-name'), rp = $('sub-repo');
    if (document.activeElement !== nm) nm.value = S.name;
    if (document.activeElement !== rp) rp.value = S.repo;
    nm.classList.toggle('is-focus', S.focus === 'name'); rp.classList.toggle('is-focus', S.focus === 'repo');
    nm.readOnly = rp.readOnly = S.sent;
    $('sub-emb').querySelectorAll('button').forEach(b => { b.classList.toggle('is-on', b.dataset.k === S.emb); b.classList.toggle('is-hover', S.hover === 'emb:' + b.dataset.k); });
    $('sub-clk').querySelectorAll('button').forEach(b => { b.classList.toggle('is-on', S.clocks.has(b.dataset.k)); b.classList.toggle('is-hover', S.hover === 'clk:' + b.dataset.k); });
    const n = count(S.emb), go = $('sub-go'), ready = S.name.trim() && S.repo.trim() && S.clocks.size;
    go.disabled = S.sent || !ready;
    go.classList.toggle('is-hover', S.hover === 'go'); go.classList.toggle('is-press', S.press === 'go'); go.classList.toggle('is-sent', S.sent);
    go.innerHTML = S.sent ? 'Submitted <b>✓</b>' : 'Submit for evaluation <b>→</b>';
    $('sub-est').textContent = S.clocks.size ? `${n} tasks × ${S.clocks.size} clock${S.clocks.size > 1 ? 's' : ''} = ${n * S.clocks.size} rollouts` : 'Pick at least one clock';
    root.classList.toggle('is-sent', S.sent);
    $('sub-title').textContent = S.sent ? 'In the queue' : 'New evaluation';
    $('sub-ok-t').textContent = S.sent ? `${S.name} · ${n * S.clocks.size} rollouts queued` : '';
  }

  $('sub-name').addEventListener('input', e => { S.name = e.target.value; render(); });
  $('sub-repo').addEventListener('input', e => { S.repo = e.target.value; render(); });
  $('sub-emb').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !S.sent) { S.emb = b.dataset.k; render(); } });
  $('sub-clk').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || S.sent) return; S.clocks.has(b.dataset.k) ? S.clocks.delete(b.dataset.k) : S.clocks.add(b.dataset.k); render(); });
  const submit = () => { if (!S.name.trim() || !S.repo.trim() || !S.clocks.size) return; if (document.activeElement) document.activeElement.blur(); S.sent = true; S.press = ''; S.focus = ''; render(); };
  root.addEventListener('submit', e => { e.preventDefault(); submit(); });
  render();

  window.SubmitDemo = {
    state: S, submit, render,
    set(patch) { Object.assign(S, patch); render(); },
    rect(sel) { const r = (typeof sel === 'string' ? document.querySelector(sel) : sel).getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; },
  };
})();
