/* In-page anchor navigation: marks the current section and draws the progress line. */
(function () {
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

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
})();
