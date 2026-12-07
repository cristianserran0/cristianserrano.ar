/* The top bar's pages, when they do not all fit: the ones that overflow
   leave the row and are listed behind the "more" button at its end
   (styles/components/side-nav.css). The row keeps the first page and the
   page you are on for as long as it can; the rest go from the end. The
   controls on the right are never touched. On phones the whole menu is
   one drop-down and this does nothing; without script every page stays
   in the row.

   The row stays while it can hold at least two pages and "more"; with
   room for fewer, the nav is marked [data-collapsed] and the drop-down
   takes over (side-nav.css). With this script running the nav carries
   [data-fit], which turns off the fixed-width fallback in the CSS. */
(function () {
  var nav = document.querySelector('.site-nav');
  var links = nav && nav.querySelector('.site-links');
  var more = nav && nav.querySelector('.site-more');
  var actions = nav && nav.querySelector('.site-actions');
  var menu = document.getElementById('more-menu');
  if (!links || !more || !actions || !menu) return;

  var items = Array.prototype.slice.call(links.children);
  var twins = Array.prototype.slice.call(menu.querySelectorAll('li'));

  // The controls are pushed to the right edge; past it, the row is too long.
  function overflows() {
    var room = nav.getBoundingClientRect().right - parseFloat(getComputedStyle(nav).paddingRight);
    return actions.getBoundingClientRect().right > room + 0.5;
  }
  function move(i, out) { items[i].hidden = out; twins[i].hidden = !out; }

  function fit() {
    var i;
    // measure with the row laid out, without dropping [data-collapsed] (side-nav.css)
    nav.setAttribute('data-measuring', '');
    for (i = 0; i < items.length; i++) move(i, false);
    more.hidden = true;
    if (links.offsetParent && overflows()) {
      more.hidden = false;
      // from the end, sparing the first page and the current one...
      for (i = items.length - 1; i > 0 && overflows(); i--) {
        if (!items[i].querySelector('[aria-current]')) move(i, true);
      }
      // ...and the current one too, when even that is not enough
      for (i = items.length - 1; i > 0 && overflows(); i--) move(i, true);
    }
    // fewer than two pages left in the row: the drop-down instead
    var shown = items.filter(function (it) { return !it.hidden; }).length;
    var collapse = !more.hidden && shown < 2;
    if (collapse) more.hidden = true;
    nav.toggleAttribute('data-collapsed', collapse);
    nav.removeAttribute('data-measuring');
    if (more.hidden && menu.matches(':popover-open')) menu.hidePopover();
  }

  nav.setAttribute('data-fit', '');

  fit();
  // from the next frame on, folding into the drop-down animates (side-nav.css)
  requestAnimationFrame(function () { requestAnimationFrame(function () { nav.setAttribute('data-ready', ''); }); });
  if (window.ResizeObserver) new ResizeObserver(fit).observe(nav);
  else window.addEventListener('resize', fit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
})();
