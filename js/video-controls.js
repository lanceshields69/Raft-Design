// Minimal video controls: play/pause and a seek bar only (no volume, overflow menu or download).
(function () {
  var ja = document.documentElement.lang === 'ja';
  var L = ja ? { play: '再生', pause: '一時停止', seek: '再生位置' } : { play: 'Play', pause: 'Pause', seek: 'Seek' };
  var ICON_PLAY = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4 2.5L13.5 8L4 13.5V2.5Z" fill="currentColor"/></svg>';
  var ICON_PAUSE = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="3" y="2" width="4" height="12" rx="1" fill="currentColor"/><rect x="9" y="2" width="4" height="12" rx="1" fill="currentColor"/></svg>';
  [].forEach.call(document.querySelectorAll('.vframe, .shot--video'), function (frame) {
    var v = frame.querySelector('video');
    if (!v) return;
    v.removeAttribute('controls');
    var bar = document.createElement('div');
    bar.className = 'vctl';
    var btn = document.createElement('button');
    btn.type = 'button';
    var seek = document.createElement('input');
    seek.type = 'range'; seek.min = 0; seek.max = 1000; seek.value = 0; seek.setAttribute('aria-label', L.seek);
    bar.appendChild(btn); bar.appendChild(seek); frame.appendChild(bar);
    var sync = function () { btn.innerHTML = v.paused ? ICON_PLAY : ICON_PAUSE; btn.setAttribute('aria-label', v.paused ? L.play : L.pause); };
    var toggle = function () { if (v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else { v.pause(); } };
    btn.addEventListener('click', toggle);
    v.addEventListener('click', toggle);
    v.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    v.addEventListener('play', sync); v.addEventListener('pause', sync);
    v.addEventListener('timeupdate', function () { if (v.duration && !seek.matches(':active')) seek.value = Math.round(v.currentTime / v.duration * 1000); seek.style.setProperty('--p', (seek.value / 10) + '%'); });
    seek.addEventListener('input', function () { if (v.duration) v.currentTime = seek.value / 1000 * v.duration; seek.style.setProperty('--p', (seek.value / 10) + '%'); });
    sync();
  });
})();

// Muted autoplay: starts when the video scrolls into view, pauses when it leaves.
(function () {
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var v = e.target;
      if (e.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else { v.pause(); }
    });
  }, { threshold: 0.4 });
  [].forEach.call(document.querySelectorAll('[data-autoplay-view]'), function (v) { v.muted = true; io.observe(v); });
})();

// Hero background videos: autoplay without controls; hold still for visitors who prefer reduced motion.
(function () {
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  [].forEach.call(document.querySelectorAll('[data-hero-video]'), function (v) { v.removeAttribute('autoplay'); v.pause(); });
})();
