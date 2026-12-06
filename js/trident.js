/* Trident Rubber project page: asset slots, sticky navigator, stat gauges, gallery modal. */
(function () {
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---- Asset slots: show the real file when it exists, the labelled placeholder when it does not ---- */
  function watchSlot(slot) {
    var m = slot.querySelector('img,video');
    if (!m) return;
    var ok = function () {
      slot.dataset.state = 'ready';
      if (slot.hasAttribute('data-flow') && m.naturalWidth) slot.style.aspectRatio = m.naturalWidth + ' / ' + m.naturalHeight;
    };
    var bad = function () { slot.dataset.state = 'missing'; };
    if (m.tagName === 'IMG') {
      if (m.complete) { m.naturalWidth ? ok() : bad(); }
      else { m.addEventListener('load', ok); m.addEventListener('error', bad); }
    } else {
      if (m.readyState >= 1) ok(); else if (m.networkState === 3) bad();
      m.addEventListener('loadedmetadata', ok); m.addEventListener('error', bad);
    }
  }
  [].forEach.call(document.querySelectorAll('[data-slot]'), watchSlot);

  [].forEach.call(document.querySelectorAll('video'), function (v) { v.muted = true; v.defaultMuted = true; });

  /* ---- Click-to-play direction videos ---- */
  [].forEach.call(document.querySelectorAll('[data-vplay]'), function (b) {
    var slot = b.closest('.slot'), v = slot.querySelector('video');
    b.addEventListener('click', function () { var p = v.play(); if (p && p.catch) p.catch(function () {}); v.focus && 0; });
    v.addEventListener('play', function () { slot.classList.add('is-playing'); });
    v.addEventListener('ended', function () { slot.classList.remove('is-playing'); v.currentTime = 0; });
  });

  /* ---- Navigator: current section + progress ---- */
  var nav = document.querySelector('[data-tnav]');
  if (nav) {
    var links = [].slice.call(nav.querySelectorAll('a[href^="#"]'));
    var secs = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
    var list = nav.querySelector('ol');
    var first = secs[0], last = secs[secs.length - 1], cur = -1, tick = 0;
    var update = function () {
      tick = 0;
      var line = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdr')) || 110) + nav.offsetHeight + innerHeight * 0.25;
      var idx = -1;
      secs.forEach(function (s, i) { if (s && s.getBoundingClientRect().top <= line) idx = i; });
      if (last && last.getBoundingClientRect().bottom < line) idx = -1;
      if (idx !== cur) {
        cur = idx;
        links.forEach(function (a, i) { i === idx ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current'); });
        if (idx > -1 && list.scrollWidth > list.clientWidth) {
          var a = links[idx];
          list.scrollTo({ left: a.offsetLeft - (list.clientWidth - a.offsetWidth) / 2, behavior: reduced.matches ? 'auto' : 'smooth' });
        }
      }
      var top = first.getBoundingClientRect().top + scrollY, end = last.getBoundingClientRect().bottom + scrollY - innerHeight;
      nav.style.setProperty('--p', Math.max(0, Math.min(1, (scrollY - top) / Math.max(1, end - top))).toFixed(3));
    };
    var queue = function () { if (!tick) tick = requestAnimationFrame(update); };
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    update();
  }

  /* ---- Gauges + count-up when the stat scrolls into view ---- */
  var gauges = [].slice.call(document.querySelectorAll('[data-gauge]'));
  if (gauges.length && 'IntersectionObserver' in window && !reduced.matches) {
    gauges.forEach(function (g) { g.classList.add('is-armed'); });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        var g = e.target, n = g.querySelector('[data-count]'), to = +n.dataset.count, t0 = performance.now();
        g.classList.add('is-in');
        (function step(t) {
          var p = Math.min(1, (t - t0) / 1800), v = Math.round(to * (1 - Math.pow(1 - p, 3)));
          n.textContent = v;
          if (p < 1) requestAnimationFrame(step);
        })(t0);
      });
    }, { threshold: 0.5 });
    gauges.forEach(function (g) { g.querySelector('[data-count]').textContent = '0'; io.observe(g); });
  }

  /* ---- Gallery modal ---- */
  var dlg = document.getElementById('gallery');
  var dataEl = document.getElementById('gallery-data');
  if (!dlg || !dataEl || typeof dlg.showModal !== 'function') return;
  var items = JSON.parse(dataEl.textContent), total = items.length, i = 0;
  var stage = dlg.querySelector('.gal__stage'), figHost = dlg.querySelector('[data-gal-fig]');
  var count = dlg.querySelector('[data-gal-count]'), cap = dlg.querySelector('[data-gal-cap]');
  var live = dlg.querySelector('[data-gal-live]'), prev = dlg.querySelector('[data-gal-prev]'), next = dlg.querySelector('[data-gal-next]');
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };
  var BASE = dataEl.dataset.base || '';
  var SEP = dataEl.dataset.sep || ': ', OF = dataEl.dataset.of || ' of ';

  function slotHTML(file, alt, r, what, caption, flow) {
    return '<span class="slot' + (flow ? ' slot--top' : '') + '" data-slot' + (flow ? ' data-flow' : '') + ' style="--r:' + r + '">' +
      '<img src="' + BASE + file + '" alt="' + esc(alt) + '" decoding="async">' +
      '<span class="slot__ph"><b>' + esc(file) + '</b><i>Placeholder</i><span>' + esc(what) + '</span>' + (caption ? '<em>' + esc(caption) + '</em>' : '') + '</span></span>';
  }
  function render(n, dir) {
    i = (n + total) % total;
    var it = items[i], html, cls = 'gal__fig';
    if (it.kind === 'set') {
      cls += ' is-set';
      html = '<span class="gal__set" role="group" aria-label="' + esc(it.title) + '">' + it.files.map(function (f) { return slotHTML(f.file, f.alt, '9 / 19.5', f.what, '', false); }).join('') + '</span>';
    } else {
      var long = it.kind === 'long';
      if (long) cls += ' is-long';
      html = slotHTML(it.file, it.alt, it.ratio, it.what, it.caption, long);
    }
    figHost.className = cls + ' is-out';
    var rp = (it.ratio || '16 / 10').split('/'); figHost.style.setProperty('--ar', (parseFloat(rp[0]) / parseFloat(rp[1])).toFixed(3));
    stage.classList.toggle('is-scroll', it.kind === 'long' || it.kind === 'set');
    stage.scrollTop = 0;
    figHost.innerHTML = html;
    [].forEach.call(figHost.querySelectorAll('[data-slot]'), watchSlot);
    requestAnimationFrame(function () { figHost.classList.remove('is-out'); });
    count.innerHTML = pad(i + 1) + ' <span>/ ' + pad(total) + '</span>';
    cap.innerHTML = '<strong>' + esc(it.title) + ' <span>· ' + esc(it.format) + '</span></strong><em>' + esc(it.caption) + '</em>';
    live.textContent = (i + 1) + OF + total + SEP + it.title + (it.caption ? '. ' + it.caption : '');
    [i + 1, i - 1].forEach(function (k) { var o = items[(k + total) % total]; if (o.file) new Image().src = BASE + o.file; });
  }
  var lastTrigger = null;
  function open(n, trigger) { lastTrigger = trigger || null; render(n); dlg.showModal(); }
  [].forEach.call(document.querySelectorAll('[data-gal-open]'), function (b) {
    b.addEventListener('click', function () { open(+b.dataset.galOpen || 0, b); });
  });
  prev.addEventListener('click', function () { render(i - 1); });
  next.addEventListener('click', function () { render(i + 1); });
  dlg.querySelector('[data-gal-close]').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('close', function () { figHost.innerHTML = ''; if (lastTrigger && lastTrigger.isConnected) lastTrigger.focus({ preventScroll: true }); });
  dlg.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); render(i + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); render(i - 1); }
    else if (e.key === 'Home') { e.preventDefault(); render(0); }
    else if (e.key === 'End') { e.preventDefault(); render(total - 1); }
  });
  /* swipe (touch and pen only; horizontal gestures win, vertical scroll stays native) */
  var sx = 0, sy = 0, tracking = false;
  stage.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse') return; tracking = true; sx = e.clientX; sy = e.clientY; });
  stage.addEventListener('pointerup', function (e) {
    if (!tracking) return; tracking = false;
    var dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) render(i + (dx < 0 ? 1 : -1));
  });
  stage.addEventListener('pointercancel', function () { tracking = false; });
})();
