/* Services: each service shows a slideshow of work. Slides push on from a new direction every 2 seconds. */
(function () {
  var shows = document.querySelectorAll('[data-slides]');
  if (!shows.length) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DIRS = [[100, 0], [0, 100], [-100, 0], [0, -100]];  // where the next slide comes from: right, bottom, left, top
  var MS = 2000, MSV = 5000, MOVE = 650, EASE = 'cubic-bezier(.65,0,.35,1)';

  function tr(el, on) { el.style.transition = on ? 'transform ' + MOVE + 'ms ' + EASE : 'none'; }
  function put(el, x, y) { el.style.transform = 'translate(' + x + '%,' + y + '%)'; }

  shows.forEach(function (box, n) {
    var imgs = Array.prototype.slice.call(box.querySelectorAll('img, video'));
    if (imgs.length < 2 || reduce) return;
    var cur = 0, step = n % 4, timer = null, busy = false, running = false;
    function hold(i) { return imgs[i].tagName === "VIDEO" ? (parseInt(imgs[i].getAttribute("data-hold"), 10) || MSV) : MS; }
    function play(i) { var v = imgs[i]; if (v.tagName !== 'VIDEO') return; try { v.currentTime = 0; var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
    function pause(i) { if (imgs[i].tagName === 'VIDEO') imgs[i].pause(); }
    imgs.forEach(function (im, i) { tr(im, false); put(im, 0, 0); im.style.visibility = i === 0 ? 'visible' : 'hidden'; if (im.tagName === 'IMG') im.loading = 'eager'; });

    function next() {
      if (busy) return;
      busy = true;
      var from = imgs[cur], to = imgs[(cur + 1) % imgs.length], d = DIRS[step % 4];
      step++;
      tr(to, false); put(to, d[0], d[1]); to.style.visibility = 'visible'; play((cur + 1) % imgs.length);
      to.getBoundingClientRect();
      tr(to, true); tr(from, true);
      put(to, 0, 0); put(from, -d[0], -d[1]);
      setTimeout(function () {
        from.style.visibility = 'hidden'; tr(from, false); put(from, 0, 0); if (from.tagName === 'VIDEO') from.pause();
        cur = (cur + 1) % imgs.length; busy = false;
      }, MOVE + 30);
      if (running) timer = setTimeout(next, hold((cur + 1) % imgs.length));
    }
    function start() { if (running) return; running = true; play(cur); timer = setTimeout(next, hold(cur)); }
    function stop() { running = false; clearTimeout(timer); timer = null; imgs.forEach(function (_, i) { pause(i); }); }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { es[0].isIntersecting ? start() : stop(); }, { threshold: .25 }).observe(box);
    } else start();
    document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); });
  });
})();
