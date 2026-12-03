/* The top bar's pages, when they do not all fit: the ones that overflow
   leave the row and are listed behind the "more" button at its end
   (styles/components/side-nav.css). The row keeps the first page and the
   page you are on for as long as it can; the rest go from the end. The
   controls on the right are never touched. On phones the whole menu is
   one drop-down and this does nothing; without script every page stays
   in the row. */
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
    if (more.hidden && menu.matches(':popover-open')) menu.hidePopover();
  }

  fit();
  if (window.ResizeObserver) new ResizeObserver(fit).observe(nav);
  else window.addEventListener('resize', fit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
})();
