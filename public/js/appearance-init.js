/* Resolve the stored appearance before first paint, so there is no flash.
   The build writes it into the page's <head>, so it costs no request, and
   adds its hash to the Content-Security-Policy (scripts/page-scripts.mjs). */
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
    // (Temperature and accent are no longer offered: the site is neutral and
    // blue, as written on <html>. A choice saved by an earlier version is
    // dropped, so nobody is left on a colour they cannot change back.)
    localStorage.removeItem('temperature'); localStorage.removeItem('accent');
    // The assistant is open unless the visitor closed it: open by default
    // where it is a panel beside the page (664px and up, assistant-shell.js
    // `wide`).
    var a = localStorage.getItem('assistant');
    // Under 664px the panel covers the page, so a page never loads with it
    // open there, even if it was left open: the visitor lands in the
    // portfolio and opens it from the button.
    if (matchMedia('(min-width: 664px)').matches && a !== 'closed') d.setAttribute('assistant', 'open');
    localStorage.removeItem('guide-type'); localStorage.removeItem('guide-measure');   // choices the guide no longer offers
    localStorage.removeItem('assistant-full');   // the assistant's full-width snap, a trial that is over
    localStorage.removeItem('guide-feedback');   // ratings were kept here before the Worker kept them (WEB-22)
    sessionStorage.removeItem('nav-variant');   // a trial that is over (the diamond stayed)
    sessionStorage.removeItem('shell-variant');   // likewise (edge to edge, content stays)
    // Experiments (data/experiments.ts): the menu shows everywhere but on
    // the live address. A choice is <html experiment-KEY="VALUE">, kept
    // for the visit; ?experiment=KEY:VALUE sets one from an address
    // ("base" as the value clears it).
    if (!/(^|\.)cristianserrano\.ar$/.test(location.hostname)) {
      d.setAttribute('experiments', '');
      var ex = location.search.match(/[?&]experiment=([a-z0-9-]+):([a-z0-9-]+)/);
      if (ex) { if (ex[2] === 'base') sessionStorage.removeItem('experiment:' + ex[1]); else sessionStorage.setItem('experiment:' + ex[1], ex[2]); }
      for (var i = 0; i < sessionStorage.length; i++) {
        var k = sessionStorage.key(i);
        if (k.indexOf('experiment:') === 0) d.setAttribute('experiment-' + k.slice(11), sessionStorage.getItem(k));
      }
    }
    var w = +localStorage.getItem('assistant-width');
    if (w) d.style.setProperty('--assistant-width', w + 'px');   // CSSOM: allowed by the CSP
  } catch (e) {}
})();
