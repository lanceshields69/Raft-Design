/* Global page hero: cross-fades between the hero photos every few seconds.
   Both images are in the HTML at load. Reduced motion shows the first image only.
   A pause/play button stops and restarts the fade (WCAG 2.2.2). */
(function () {
  var box = document.querySelector('[data-gl-fade]');
  if (!box) return;
  var imgs = Array.prototype.slice.call(box.querySelectorAll('img'));
  if (imgs.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var section = box.closest('.gl-photo');
  var btn = section && section.querySelector('[data-gl-pause]');
  var interval = parseInt(box.getAttribute('data-interval'), 10) || 3000;
  var cur = 0, timer = null, userPaused = false, visible = true;

  imgs.forEach(function (im) { im.loading = 'eager'; });

  function show(n) {
    imgs[cur].classList.remove('is-active');
    cur = n % imgs.length;
    imgs[cur].classList.add('is-active');
  }
  function run() { return !userPaused && visible && !document.hidden; }
  function sync() {
    clearInterval(timer); timer = null;
    if (run()) timer = setInterval(function () { show(cur + 1); }, interval);
  }

  if (btn) {
    section.classList.add('is-ready');
    btn.addEventListener('click', function () {
      userPaused = !userPaused;
      btn.setAttribute('aria-pressed', String(userPaused));
      btn.setAttribute('aria-label', btn.getAttribute(userPaused ? 'data-label-play' : 'data-label-pause'));
      sync();
    });
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; sync(); }, { threshold: .1 }).observe(box);
  }
  document.addEventListener('visibilitychange', sync);
  sync();
})();
