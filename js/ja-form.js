/* Japanese inquiry form (shared by /ja/offerings/ and the Japanese Trident page). Posts to the same Formspree form as /ja/contact/. */
(function () {
  var form = document.querySelector('[data-jform]');
  if (!form) return;
  var ok = document.querySelector('[data-jok]'), err = form.querySelector('[data-jerr]');
  var btn = form.querySelector('[data-jsubmit]'), lab = form.querySelector('[data-jlabel]');
  var topics = [].slice.call(form.querySelectorAll('[data-jtopics] input'));
  var label = lab.textContent, busy = false;

  /* "pick at least one" for the consultation topics: native validation, one message on the first box */
  function syncTopics() {
    var any = topics.some(function (t) { return t.checked; });
    topics[0].setCustomValidity(any ? '' : '1つ以上お選びください。');
  }
  topics.forEach(function (t) { t.addEventListener('change', syncTopics); });
  syncTopics();

  function setBusy(b) { busy = b; btn.disabled = b; form.setAttribute('aria-busy', String(b)); lab.textContent = b ? '送信中…' : label; }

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
