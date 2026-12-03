/* Review checks (components/Check.astro), on the dev server only: Layout.astro
   loads this file only there. Yes, No or a comment on a check is sent to
   /__review (astro.config.mjs), which appends it to review/answers.jsonl.
   On load, each check shows its latest answer. */
(function () {
  var checks = document.querySelectorAll('[data-check]');
  if (!checks.length) return;

  function show(el, a) {
    el.dataset.answered = a ? a.answer : '';
    el.querySelectorAll('[data-answer]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(!!a && b.dataset.answer === a.answer));
    });
    var said = el.querySelector('.review-check-said');
    said.hidden = !(a && a.comment);
    said.textContent = a && a.comment ? a.comment : '';
  }

  // the number on the Checks button: questions in the menu not answered yet
  function count() {
    var badge = document.querySelector('[data-checks-count]');
    if (!badge) return;
    var open = {};
    document.querySelectorAll('#checks [data-check]').forEach(function (el) {
      if (!el.dataset.answered) open[el.dataset.check] = true;
    });
    var n = Object.keys(open).length;
    badge.hidden = !n;
    badge.textContent = n;
    var toggle = badge.closest('[data-checks-toggle]');
    if (toggle) toggle.setAttribute('aria-label', n ? 'Checks: ' + n + ' open' : 'Checks: nothing open');
  }

  function send(el, answer, comment) {
    var body = {
      id: el.dataset.check,
      page: location.pathname,
      question: el.querySelector('.review-check-question').textContent.trim(),
      answer: answer,
      comment: comment || '',
    };
    fetch('/__review', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { if (!r.ok) throw new Error(r.status); })
      .then(function () {
        document.querySelectorAll('[data-check="' + body.id + '"]').forEach(function (x) { show(x, body); });
        count();
      })
      .catch(function () { alert('The answer was not saved. Is the dev server running?'); });
  }

  checks.forEach(function (el) {
    var box = el.querySelector('.review-check-comment');
    var area = box.querySelector('textarea');
    el.querySelectorAll('[data-answer]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.dataset.answer === 'comment') {
          box.hidden = !box.hidden;
          if (!box.hidden) area.focus();
          return;
        }
        send(el, b.dataset.answer, '');
      });
    });
    box.querySelector('[data-send]').addEventListener('click', function () {
      if (!area.value.trim()) return area.focus();
      send(el, 'comment', area.value.trim());
      area.value = '';
      box.hidden = true;
    });
    area.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) box.querySelector('[data-send]').click();
    });
  });

  fetch('/__review').then(function (r) { return r.json(); }).then(function (latest) {
    checks.forEach(function (el) { show(el, latest[el.dataset.check]); });
    count();
  }).catch(count);
})();
