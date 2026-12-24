/* Alpha only (Layout.astro leaves it out of other builds): the preview follows new builds by itself. Every 30 seconds,
   and when the tab comes back into view, it asks /version.json (written by
   scripts/guide-index.mjs at each build: the commit, or the build time);
   when the answer changes, the page reloads and comes back to where it was
   scrolled. Does nothing anywhere else -- beta and the live site never
   reload on their own. */
(function () {
  if (!/^alpha-/.test(location.hostname)) return;
  var KEY = 'alpha-refresh';
  var page = document.querySelector('[data-app="main"]');
  function scroller() {
    return page && getComputedStyle(page).overflowY === 'auto' ? page : (document.scrollingElement || document.documentElement);
  }
  function get() { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch (e) { return null; } }
  function set(v) { try { v === null ? sessionStorage.removeItem(KEY) : sessionStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} }

  // coming back from our own reload: the same place on the same page
  var back = get();
  if (back && back.path === location.pathname) {
    set(null);
    var restore = function () { scroller().scrollTop = back.top; };
    requestAnimationFrame(restore);
    window.addEventListener('load', restore);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(restore);
  }

  var seen = null;
  function check() {
    fetch('/version.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (v) {
      if (!v || !v.version) return;
      if (seen === null) { seen = v.version; return; }
      if (v.version === seen) return;
      set({ path: location.pathname, top: Math.round(scroller().scrollTop) });
      location.reload();
    }).catch(function () {});
  }
  check();
  setInterval(check, 30000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
})();
