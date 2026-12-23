/* The Experiments menu: choosing an option applies it at once, with no
   reload, and keeps it for the visit (site-init.js restores it on
   the next page). The first option of each experiment is what the site
   does now: it needs no attribute. */
(function () {
  var d = document.documentElement;
  var links = document.querySelectorAll('[data-experiment]');
  if (!links.length) return;
  function mark() {
    Array.prototype.forEach.call(links, function (a) {
      var now = d.getAttribute('experiment-' + a.getAttribute('data-experiment'));
      var on = now ? now === a.getAttribute('data-value') : a.hasAttribute('data-base');
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }
  Array.prototype.forEach.call(links, function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var key = a.getAttribute('data-experiment'), value = a.getAttribute('data-value'), base = a.hasAttribute('data-base');
      try { base ? sessionStorage.removeItem('experiment:' + key) : sessionStorage.setItem('experiment:' + key, value); } catch (err) {}
      if (base) d.removeAttribute('experiment-' + key); else d.setAttribute('experiment-' + key, value);
      mark();
    });
  });
  mark();
})();
