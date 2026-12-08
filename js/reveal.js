/* Shared reveals for the top-level pages: [data-split] text slides up line by line, [data-rise] objects rise and fade in. */
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { document.documentElement.classList.remove('js-split'); return; }
  var splits = [];

  function split(el) {
    if (!el.__orig) el.__orig = el.innerHTML;
    el.innerHTML = el.__orig;
    var frag = document.createDocumentFragment(), words = [];
    var cjk = /[\u3040-\u30ff\u3400-\u9fff\uff00-\uffef]/.test(el.textContent);
    Array.prototype.slice.call(el.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        if (cjk) {
          // Japanese has no spaces: one inline span per character keeps the browser's own line-breaking rules
          Array.from(n.textContent).forEach(function (c) {
            if (/\s/.test(c)) { frag.appendChild(document.createTextNode(' ')); words.push({ sp: true, t: ' ' }); return; }
            var w = document.createElement('span'); w.textContent = c; frag.appendChild(w); words.push({ el: w, t: c });
          });
        } else {
          n.textContent.split(/(\s+)/).forEach(function (t) {
            if (!t) return;
            if (/^\s+$/.test(t)) { frag.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span'); w.style.display = 'inline-block'; w.textContent = t;
            frag.appendChild(w); words.push({ el: w, t: t });
          });
        }
      } else frag.appendChild(n.cloneNode(true));
    });
    el.innerHTML = ''; el.appendChild(frag);
    var lines = [], top = null;
    words.forEach(function (w) {
      if (w.sp) { if (lines.length) lines[lines.length - 1].push(w.t); return; }
      var t = w.el.offsetTop;
      if (top === null || Math.abs(t - top) > 3) { lines.push([]); top = t; }
      lines[lines.length - 1].push(w.t);
    });
    el.innerHTML = '';
    lines.forEach(function (ws, i) {
      var l = document.createElement('span'); l.className = 'sl'; l.setAttribute('aria-hidden', 'true');
      var s = document.createElement('span'); s.className = 'sl__i'; s.textContent = cjk ? ws.join('') : ws.join(' ');
      s.style.setProperty('--i', Math.min(i, 8)); l.appendChild(s); el.appendChild(l);
    });
    var sr = document.createElement('span');
    sr.textContent = el.__orig.replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&');
    sr.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap';
    el.appendChild(sr);
    el.classList.add('is-split');
  }

  function init() {
    clearTimeout(window.__rvTimer);
    var targets = Array.prototype.slice.call(document.querySelectorAll('[data-split]'));
    targets.forEach(function (el) { split(el); splits.push(el); });

    // text already on screen gets a stagger by reading order; the rest reveals when scrolled to
    var vh = innerHeight, n = 0;
    targets.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < vh * 0.9 && r.bottom > 0) el.style.setProperty('--d', Math.min(120 + n++ * 130, 700) + 'ms');
    });

    var io = new IntersectionObserver(function (es) {
      es.filter(function (e) { return e.isIntersecting; })
        .sort(function (a, b) { return a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left; })
        .forEach(function (e, i) {
          var t = e.target;
          if (t.hasAttribute('data-rise') && !t.style.getPropertyValue('--d')) t.style.setProperty('--d', Math.min(i * 110, 440) + 'ms');
          t.classList.add('is-in'); io.unobserve(t);
        });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    targets.forEach(function (el) { io.observe(el); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-rise]'), function (el) { io.observe(el); });
    document.documentElement.classList.remove('js-split');
    // don't rely on the observer's first callback for what's already on screen
    var first = Array.prototype.slice.call(document.querySelectorAll('[data-split],[data-rise]')).filter(function (el) {
      var r = el.getBoundingClientRect(); return r.top < innerHeight * 0.92 && r.bottom > 0;
    });
    requestAnimationFrame(function () {
      first.forEach(function (el, i) {
        if (el.classList.contains('is-in')) return;
        if (el.hasAttribute('data-rise') && !el.style.getPropertyValue('--d')) el.style.setProperty('--d', Math.min(i * 110, 440) + 'ms');
        el.classList.add('is-in'); io.unobserve(el);
      });
    });
    // rise elements stay hidden until they enter (html.rv-ready)
    document.documentElement.classList.add('rv-ready');

    var w = innerWidth, tm;
    addEventListener('resize', function () {
      if (innerWidth === w) return; w = innerWidth;
      clearTimeout(tm);
      tm = setTimeout(function () {
        splits.forEach(function (el) {
          var on = el.classList.contains('is-in');
          el.classList.add('no-t'); split(el);
          if (on) el.classList.add('is-in');
          requestAnimationFrame(function () { el.classList.remove('no-t'); });
        });
      }, 200);
    });
  }
  function ready() {
    var f = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    Promise.race([f, new Promise(function (r) { setTimeout(r, 1200); })]).then(init);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
})();
