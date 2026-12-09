/* Tooltips are drawn by CSS (ds/core/components/tooltip.css): a control's
   aria-label, shown on hover and on keyboard focus. The one thing CSS
   cannot do is close one with Escape while the pointer or the focus is
   still on the control (WCAG 1.4.13). Escape marks that control; the mark
   comes off when the pointer or the focus leaves it.

   It also keeps tooltips "warm": once one has shown under the pointer
   (after --delay-hint), <html data-tooltips-warm> is set, and the next
   one shows without the wait. The mark comes off --delay-hint-warm after
   the pointer leaves every tooltip, so a first tooltip still waits. */
(function () {
  var SELECTOR = '.button[data-has-text="false"], [data-tooltip]';
  var dismissed = [];
  function restore(event) {
    dismissed = dismissed.filter(function (el) {
      if (event && el.contains(event.target)) return true;
      el.removeAttribute('data-tooltip-dismissed');
      return false;
    });
  }
  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') return;
    Array.prototype.forEach.call(document.querySelectorAll(SELECTOR), function (el) {
      if (!el.matches(':hover, :focus-visible')) return;
      el.setAttribute('data-tooltip-dismissed', '');
      dismissed.push(el);
    });
  });
  document.addEventListener('pointerover', function (event) { if (dismissed.length) restore(event); });

  var root = document.documentElement, showing = null, cooling = null;
  function ms(name, fallback) {
    var v = getComputedStyle(root).getPropertyValue(name).trim();
    var n = parseFloat(v);
    return isNaN(n) ? fallback : /ms$/.test(v) ? n : n * 1000;
  }
  document.addEventListener('pointerover', function (event) {
    if (event.pointerType === 'touch') return;
    var on = event.target.closest && event.target.closest(SELECTOR);
    if (on) {
      clearTimeout(cooling);
      if (!root.hasAttribute('data-tooltips-warm')) {
        clearTimeout(showing);
        showing = setTimeout(function () { if (on.matches(':hover')) root.setAttribute('data-tooltips-warm', ''); }, ms('--delay-hint', 500));
      }
    } else {
      clearTimeout(showing);
      clearTimeout(cooling);
      cooling = setTimeout(function () { root.removeAttribute('data-tooltips-warm'); }, ms('--delay-hint-warm', 600));
    }
  });
  document.addEventListener('focusin', function (event) { if (dismissed.length) restore(event); });
})();
