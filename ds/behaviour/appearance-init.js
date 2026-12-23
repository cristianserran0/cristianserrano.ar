/* Resolve the stored appearance before first paint, so there is no flash.
   The build writes it into the page's <head>, so it costs no request, and
   adds its hash to the Content-Security-Policy (scripts/page-scripts.mjs).
   What belongs to one app (the assistant's state, trials) is that app's own
   script, run after this one: public/js/site-init.js here. */
(function () {
  var d = document.documentElement;
  // Until the page has loaded, nothing in the shell may animate
  // (ds/core/shell/shell.css, [loading]): a style or a width that settles a frame
  // late must not play as a move. Taken off once the page stands still.
  d.setAttribute('loading', '');
  window.addEventListener('load', function () {
    requestAnimationFrame(function () { requestAnimationFrame(function () { d.removeAttribute('loading'); }); });
  });
  try {
    var s = localStorage.getItem('scheme');
    if (s === 'light' || s === 'dark') d.setAttribute('scheme', s);
  } catch (e) {}
})();
