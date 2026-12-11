/* Language picker: a button that opens a short list of language links. Plain links, no redirects. */
(function () {
  var pickers = document.querySelectorAll('[data-lang-pick]');
  if (!pickers.length) return;
  pickers.forEach(function (box) {
    var btn = box.querySelector('.lang-pick__btn');
    var menu = box.querySelector('.lang-pick__menu');
    if (!btn || !menu) return;
    function open(on) {
      btn.setAttribute('aria-expanded', String(on));
      menu.hidden = !on;
    }
    btn.addEventListener('click', function () { open(menu.hidden); });
    document.addEventListener('click', function (e) { if (!box.contains(e.target)) open(false); });
    box.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !menu.hidden) { open(false); btn.focus(); }
    });
    box.addEventListener('focusout', function (e) {
      if (e.relatedTarget && !box.contains(e.relatedTarget)) open(false);
    });
  });
})();
