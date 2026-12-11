/* Free site teardown form (global landing page, any language). Posts to Formspree.
   Every message comes from data attributes that the page template fills from the
   language's content file, so no language is hard-coded here. */
(function () {
  var form = document.querySelector('[data-gform]');
  if (!form) return;
  var ok = document.querySelector('[data-gok]'), err = form.querySelector('[data-gerr]');
  var btn = form.querySelector('[data-gsubmit]'), lab = form.querySelector('[data-glabel]');
  var topics = [].slice.call(form.querySelectorAll('[data-gtopics] input'));
  var label = lab.textContent, busy = false;
  var msgTopics = form.getAttribute('data-msg-topics') || '';
  var msgSending = form.getAttribute('data-msg-sending') || '';

  /* "pick at least one" for the topics: native validation, one message on the first box */
  function syncTopics() {
    var any = topics.some(function (t) { return t.checked; });
    if (topics.length) topics[0].setCustomValidity(any ? '' : msgTopics);
  }
  topics.forEach(function (t) { t.addEventListener('change', syncTopics); });
  syncTopics();

  function setBusy(b) { busy = b; btn.disabled = b; form.setAttribute('aria-busy', String(b)); lab.textContent = b ? msgSending : label; }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (busy) return;
    err.hidden = true;
    if (!form.reportValidity()) return;
    setBusy(true);
    fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
      .then(function (r) {
        if (!r.ok) throw new Error('send');
        form.reset(); syncTopics(); form.hidden = true; ok.hidden = false; ok.focus();
      })
      .catch(function () { err.hidden = false; })
      .then(function () { setBusy(false); });
  });
})();
