/* Back from a case study takes you where you were: the page you opened
   it from (Home, Side projects…), scrolled where you left it, with the
   same "Read more" sections open.

   A case study's Back arrow points at the page it was opened from (the
   referrer, if it is a page of this site; Home otherwise). When that page
   is the previous entry in the tab's history, the arrow goes back through
   history, so the browser restores the page as it was. Otherwise the
   page puts itself back from what it noted while you were on it.

   Every other page notes, for the visit only (sessionStorage), how far
   it is scrolled and which <details> are open, and restores them only
   on the way BACK (the browser's back button, or a Back arrow).
   Arriving any other way starts at the top.

   On wide screens the page scrolls inside the main app, which a
   browser does not put back by itself; on phones the window scrolls. */
(function () {
  var page = document.querySelector('[data-app="main"]');
  var here = location.pathname;
  function scroller() {
    return page && getComputedStyle(page).overflowY === 'auto' ? page : (document.scrollingElement || document.documentElement);
  }
  function get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch (e) {} }
  function isPiece(path) { return /^\/work\/[^/]+\/?$/.test(path); }

  if (isPiece(here)) {
    var from = null, viaHistory = false;
    try {
      var r = new URL(document.referrer);
      if (r.origin === location.origin && !isPiece(r.pathname)) { from = r.pathname; viaHistory = true; }
    } catch (e) {}
    // reloaded, or arrived without a referrer: the page noted on the way in
    if (from) set('back:from:' + here, from);
    else from = get('back:from:' + here);
    document.querySelectorAll('a[aria-label="Back"]').forEach(function (a) {
      if (from) a.setAttribute('href', from);
      a.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;   // a new tab: just the address
        set('back:returning', a.getAttribute('href'));
        if (viaHistory && history.length > 1) { e.preventDefault(); history.back(); }
      });
    });
    return;
  }

  var KEY = 'back:' + here;
  var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  var back = (nav && nav.type === 'back_forward') || get('back:returning') === here;
  set('back:returning', null);
  var details = document.querySelectorAll('#content details');
  var saved = null;
  try { saved = JSON.parse(get(KEY)); } catch (e) {}
  if (back && saved) {
    (saved.open || []).forEach(function (i) { if (details[i]) details[i].open = true; });
    if (saved.top > 0) scroller().scrollTop = saved.top;
  } else set(KEY, null);

  var waiting = false;
  function note() {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(function () {
      waiting = false;
      var open = [];
      details.forEach(function (d, i) { if (d.open) open.push(i); });
      set(KEY, JSON.stringify({ top: Math.round(scroller().scrollTop), open: open }));
    });
  }
  if (page) page.addEventListener('scroll', note, { passive: true });
  window.addEventListener('scroll', note, { passive: true });
  details.forEach(function (d) { d.addEventListener('toggle', note); });
  window.addEventListener('pagehide', note);
})();
