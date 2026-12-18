(function () {
  // Preserve bookmarks from the former overview table.
  if (location.pathname.endsWith('/simulation.html') && /^#task-(id-map|[0-9]+)$/.test(location.hash)) {
    location.replace('task-id-map.html' + location.search + (location.hash === '#task-id-map' ? '' : location.hash));
    return;
  }
  // ---- mobile menu ----
  var menuBtn = document.querySelector('.menu-btn');
  menuBtn.addEventListener('click', function () {
    var open = document.body.classList.toggle('nav-open');
    menuBtn.setAttribute('aria-expanded', open);
  });
  document.querySelector('.main-frame').addEventListener('click', function () {
    document.body.classList.remove('nav-open');
    menuBtn.setAttribute('aria-expanded', 'false');
  });

  // The first entry is the page title. Track sections in the right-hand contents only.
  var toc = document.querySelector('.toc-inner');
  if (toc) {
    var tocLinks = Array.from(toc.querySelectorAll('a'));
    var heads = tocLinks.map(function (link) { return document.getElementById(link.hash.slice(1)); });
    var header = document.querySelector('.header');
    var activeLink;

    function currentSection() {
      var root = document.documentElement;
      // Near the end, multiple links can scroll to exactly the same position.
      if (window.scrollY + root.clientHeight >= root.scrollHeight - 1) {
        var target = heads.indexOf(document.getElementById(location.hash.slice(1)));
        if (target > 0 && heads[target].getBoundingClientRect().top >= header.offsetHeight - 1) return target;
        if (window.scrollY > 1) return heads.length - 1;
      }
      // Use the same offsets as native fragment navigation, including at other font sizes.
      var inset = parseFloat(getComputedStyle(root).scrollPaddingTop);
      for (var i = heads.length - 1; i > 0; i--) {
        var margin = parseFloat(getComputedStyle(heads[i]).scrollMarginTop);
        if (heads[i].getBoundingClientRect().top <= inset + margin + 1) return i;
      }
      return 0;
    }

    function syncToc() {
      var next = tocLinks[currentSection()];
      if (next !== activeLink) {
        if (activeLink) {
          activeLink.classList.remove('active');
          activeLink.removeAttribute('aria-current');
        }
        next.classList.add('active');
        next.setAttribute('aria-current', 'location');
        activeLink = next;
      }
      // Keep the current entry visible without moving the document.
      if (toc.scrollHeight > toc.clientHeight) {
        var bottom = next.offsetTop + next.offsetHeight;
        if (next.offsetTop < toc.scrollTop) toc.scrollTop = next.offsetTop;
        else if (bottom > toc.scrollTop + toc.clientHeight) toc.scrollTop = bottom - toc.clientHeight;
      }
    }
    window.addEventListener('scroll', syncToc, { passive: true });
    window.addEventListener('hashchange', syncToc);
    window.addEventListener('resize', syncToc);
    window.addEventListener('load', syncToc);
    syncToc();
  }

  // ---- lightbox ----
  var lb = document.querySelector('.lightbox');
  var zoom = lb.querySelector('.lightbox-zoom');
  document.addEventListener('click', function (ev) {
    var trigger = ev.target.closest('a[aria-haspopup="dialog"][href$=".png"], figure.wide img');
    if (!trigger || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey) return;
    ev.preventDefault();
    var figure = trigger.closest('figure');
    var img = (figure || trigger).querySelector('img');
    var cap = figure && (figure.querySelector('figcaption span') || figure.querySelector('figcaption'));
    var preview = zoom.querySelector('img');
    preview.src = trigger.href || img.src;
    preview.alt = img.alt;
    lb.querySelector('p').textContent = cap ? cap.textContent : img.alt;
    zoom.setAttribute('aria-pressed', 'false');
    lb.showModal();
  });
  zoom.addEventListener('click', function () {
    zoom.setAttribute('aria-pressed', String(zoom.getAttribute('aria-pressed') !== 'true'));
  });
  lb.addEventListener('click', function (ev) {
    if (!ev.target.closest('.lightbox-zoom')) lb.close();
  });

  // ---- search ----
  var modal = document.querySelector('.search-modal');
  var input = modal.querySelector('input');
  var list = modal.querySelector('.search-results');
  var index = window.SEARCH_INDEX || [];
  var selIdx = 0;

  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function mark(text, terms) {
    // Match raw text once. Later terms must never match markup or entities.
    if (!terms.length) return esc(text);
    var alternatives = terms.slice().sort((a, b) => b.length - a.length)
      .map(term => term.replace(/[.*+?^$()|[\]{}\\]/g, '\\$&'));
    var regex = new RegExp(alternatives.join('|'), 'gi');
    var offset = 0, out = '';
    for (const match of text.matchAll(regex)) {
      out += esc(text.slice(offset, match.index)) + '<mark>' + esc(match[0]) + '</mark>';
      offset = match.index + match[0].length;
    }
    return out + esc(text.slice(offset));
  }
  function snippet(text, term) {
    var i = text.toLowerCase().indexOf(term);
    if (i < 0) return text.slice(0, 110) + (text.length > 110 ? '…' : '');
    var s = Math.max(0, i - 45);
    return (s > 0 ? '…' : '') + text.slice(s, s + 120) + (s + 120 < text.length ? '…' : '');
  }
  function render() {
    var q = input.value.trim().toLowerCase();
    var terms = q.split(/\s+/).filter(Boolean);
    var res = index.map(function (d) {
      var hay = (d.t + ' ' + d.g + ' ' + d.n + ' ' + d.e.join(' ') + ' ' + (d.a || []).join(' ') + ' ' + d.x).toLowerCase();
      var score = 0;
      for (var i = 0; i < terms.length; i++) {
        if (hay.indexOf(terms[i]) < 0) return null;
        if ((d.a || []).some(function (id) { return id.toLowerCase() === terms[i]; })) score += 20;
        if (d.t.toLowerCase().indexOf(terms[i]) >= 0) score += 10;
        if (d.g.toLowerCase().indexOf(terms[i]) >= 0) score += 3;
        score += 1;
      }
      return { d: d, s: score };
    }).filter(Boolean);
    if (terms.length) res.sort(function (a, b) { return b.s - a.s; });
    res = res.slice(0, 40);
    if (!res.length) { list.innerHTML = '<li class="empty">' + (document.documentElement.lang === 'zh-Hans' ? '未找到相关结果 · “' : 'No results for “') + esc(q) + '”</li>'; return; }
    selIdx = 0;
    list.innerHTML = res.map(function (r, i) {
      var d = r.d;
      var meta = d.g + (d.e.length ? ' · ' + d.e.join(' ') : '');
      var snip = terms.length && d.x ? '<span class="sr-snip">' + mark(snippet(d.x, terms[terms.length - 1]), terms) + '</span>' : '';
      return '<li><a href="' + d.u + '"' + (i === 0 ? ' class="sel"' : '') + '>' + '<strong>' + mark(d.t, terms) + '</strong> <span class="sr-meta">' + esc(meta) + '</span>' + snip + '</a></li>';
    }).join('');
  }
  function openSearch() { modal.hidden = false; input.value = ''; render(); input.focus(); }
  function closeSearch() { modal.hidden = true; }
  document.querySelector('.search-btn').addEventListener('click', openSearch);
  modal.querySelector('.search-close').addEventListener('click', closeSearch);
  modal.addEventListener('click', function (e) { if (e.target === modal) closeSearch(); });
  list.addEventListener('click', function (ev) { if (ev.target.closest('a')) closeSearch(); });
  input.addEventListener('input', render);
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); modal.hidden ? openSearch() : closeSearch(); return; }
    if (e.key === 'Escape') { closeSearch(); return; }
    if (modal.hidden) return;
    var links = list.querySelectorAll('a');
    if (!links.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      links[selIdx].classList.remove('sel');
      selIdx = (selIdx + (e.key === 'ArrowDown' ? 1 : links.length - 1)) % links.length;
      links[selIdx].classList.add('sel');
      links[selIdx].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      e.preventDefault(); closeSearch(); location.href = links[selIdx].getAttribute('href');
    }
  });
})();
