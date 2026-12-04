// News page filters (All / Articles / Press): shows or hides cards by data-cat.
(function () {
  var bar = document.querySelector('[data-news-filters]');
  if (!bar) return;
  var items = [].slice.call(document.querySelectorAll('.news__grid > li'));
  bar.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-filter]');
    if (!btn) return;
    var f = btn.getAttribute('data-filter');
    [].forEach.call(bar.querySelectorAll('[data-filter]'), function (b) {
      b.classList.toggle('is-active', b === btn);
      b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
    });
    items.forEach(function (li) { li.hidden = f !== 'all' && li.getAttribute('data-cat') !== f; });
  });
})();
