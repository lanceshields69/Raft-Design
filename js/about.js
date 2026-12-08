/* About page: line-by-line text reveals, services accordion, beliefs carousel, bio toggle. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- text reveal ---------- */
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
    sr.textContent = el.__orig.replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '');
    sr.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap';
    el.appendChild(sr);
    el.classList.add('is-split');
  }
  function replay(root) {
    root.querySelectorAll('[data-split]').forEach(function (e) { e.classList.remove('is-in'); });
    void root.offsetWidth;
    requestAnimationFrame(function () { root.querySelectorAll('[data-split]').forEach(function (e) { e.classList.add('is-in'); }); });
  }

  function init() {
    if (reduce) return;
    var targets = Array.prototype.slice.call(document.querySelectorAll('[data-split]'));
    targets.forEach(function (el) { split(el); splits.push(el); });
    document.documentElement.classList.remove('js-split');
    clearTimeout(window.__rvTimer);
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -10% 0px' });
    targets.forEach(function (el) {
      // text in panels / beliefs is revealed by their own observers or when it opens
      if (el.closest('.ab-acc__panel') || el.closest('.ab-bel__art')) return;
      io.observe(el);
    });
    // don't rely on the observer's first callback for what's already on screen
    requestAnimationFrame(function () {
      targets.forEach(function (el) {
        if (el.closest('.ab-acc__panel') || el.closest('.ab-bel__art') || el.classList.contains('is-in')) return;
        var r = el.getBoundingClientRect();
        if (r.top < innerHeight * 0.92 && r.bottom > 0) { el.classList.add('is-in'); io.unobserve(el); }
      });
    });
    var fades = document.querySelectorAll('[data-fade]');
    fades.forEach(function (f) { Array.prototype.forEach.call(f.children, function (c, i) { c.style.setProperty('--i', Math.min(i, 10)); }); });
    var fio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); fio.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -10% 0px' });
    fades.forEach(function (f) { fio.observe(f); });

    // first belief and the pre-opened panel reveal when scrolled into view
    [document.querySelector('.ab-acc__item.is-open .ab-acc__panel'), document.querySelector('.ab-bel__art.is-active')].forEach(function (box) {
      if (!box) return;
      var o = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { replay(box); o.disconnect(); } }, { rootMargin: '0px 0px -15% 0px' });
      o.observe(box);
    });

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
  function ready() { (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(init); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();

  /* ---------- accordion (01) ---------- */
  var acc = document.querySelector('[data-acc]');
  if (acc) {
    var items = Array.prototype.slice.call(acc.querySelectorAll('.ab-acc__item'));
    var set = function (item, open) {
      var b = item.querySelector('button'), p = item.querySelector('.ab-acc__panel');
      item.classList.toggle('is-open', open); b.setAttribute('aria-expanded', String(open));
      if (open) { p.removeAttribute('inert'); if (!reduce) replay(p); } else p.setAttribute('inert', '');
    };
    items.forEach(function (item) {
      item.querySelector('button').addEventListener('click', function () {
        var open = !item.classList.contains('is-open');
        items.forEach(function (o) { if (o !== item && o.classList.contains('is-open')) set(o, false); });
        set(item, open);
      });
    });
  }

  /* ---------- beliefs carousel (02) ---------- */
  var root = document.querySelector('[data-beliefs]');
  if (root) {
    var arts = Array.prototype.slice.call(root.querySelectorAll('.ab-bel__art'));
    var dots = Array.prototype.slice.call(root.querySelectorAll('.ab-bel__dots button'));
    var cur = root.querySelector('[data-bel-cur]'), idx = 0;
    var show = function (n) {
      n = (n + arts.length) % arts.length;
      if (n === idx) return;
      var old = arts[idx]; idx = n;
      old.classList.remove('is-active');
      setTimeout(function () { if (old !== arts[idx]) old.querySelectorAll('[data-split]').forEach(function (e) { e.classList.remove('is-in'); }); }, 280);
      arts[idx].classList.add('is-active');
      dots.forEach(function (d, i) { if (i === idx) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
      cur.textContent = ('0' + (idx + 1)).slice(-2);
      if (!reduce) replay(arts[idx]);
    };
    dots.forEach(function (d, i) { d.addEventListener('click', function () { show(i); }); });
    root.querySelector('[data-bel-prev]').addEventListener('click', function () { show(idx - 1); });
    root.querySelector('[data-bel-next]').addEventListener('click', function () { show(idx + 1); });
    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') show(idx - 1); else if (e.key === 'ArrowRight') show(idx + 1);
    });
    var sx = null, stage = root.querySelector('.ab-bel__stage');
    stage.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; sx = null;
      if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1));
    });
  }

  /* ---------- bio toggle (04) ---------- */
  var b = document.querySelector('[data-bio-toggle]'), m = document.getElementById('bio-more');
  if (b && m) b.addEventListener('click', function () {
    var open = b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', String(open)); m.hidden = !open;
    var lab = b.querySelector('[data-bio-label]');
    lab.textContent = open ? (lab.dataset.less || 'Show less') : (lab.dataset.more || 'More about Lance');
  });
})();
