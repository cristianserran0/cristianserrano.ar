/* How visitors use the site (WEB-22): this page seen, how far it was
   scrolled, what was clicked, which "See more" was opened, the assistant
   opened. Sent to /api/event (worker/visits.js) with sendBeacon, so it
   never holds a page up. No cookies, nothing stored on the device.

   Not at all for browsers that ask not to be tracked (Global Privacy
   Control, Do Not Track), nor on the dev server or /analytics/ itself.
   src/assistant/ reads window.Visits.on to tell the assistant the same.

   The ?r= tag: a link like cristianserrano.ar/?r=doctolib, from a CV or a
   cover letter, says which application the visit came from. It is sent
   with the first page and then taken out of the address bar. */
(function () {
  var off = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1' || window.doNotTrack === '1'
    || location.port === '4321' || location.pathname.indexOf('/analytics') === 0;
  window.Visits = { on: !off };
  if (off || !navigator.sendBeacon) return;

  var path = location.pathname;
  function send(e) {
    e.path = path;
    try { navigator.sendBeacon('/api/event', new Blob([JSON.stringify(e)], { type: 'application/json' })); } catch (x) {}
  }

  // ---- the page, with where the visit came from ----
  var params = new URLSearchParams(location.search);
  var ref = (params.get('r') || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40);
  var referrer = '';
  try { var r = new URL(document.referrer); if (r.host !== location.host) referrer = r.hostname; } catch (x) {}
  send({ type: 'view', ref: ref || undefined, referrer: referrer || undefined });
  if (params.has('r')) {
    params.delete('r');
    var rest = params.toString();
    history.replaceState(history.state, '', path + (rest ? '?' + rest : '') + location.hash);
  }

  // ---- how far it was read: 25, 50, 75, 100% of the page, once each ----
  // Wide layouts scroll the page panel; phones scroll the window.
  var marks = [25, 50, 75, 100], reached = 0;
  function depth() {
    var panel = document.querySelector('.page');
    var el = panel && getComputedStyle(panel).overflowY === 'auto' ? panel : document.documentElement;
    var seen = el === panel ? panel.scrollTop + panel.clientHeight : window.scrollY + window.innerHeight;
    var pct = el.scrollHeight ? (seen / el.scrollHeight) * 100 : 100;
    while (reached < marks.length && pct >= marks[reached] - 2) send({ type: 'scroll', detail: marks[reached++] });
  }
  var queued = false;
  function onScroll() { if (!queued) { queued = true; setTimeout(function () { queued = false; depth(); }, 250); } }
  document.addEventListener('scroll', onScroll, { capture: true, passive: true });
  window.addEventListener('load', depth);

  // ---- clicks that say something: a case study, LinkedIn, email, contact, the CV's PDF, any other site ----
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) {
      if (e.target.closest && e.target.closest('[data-assistant-toggle]') && !document.documentElement.hasAttribute('assistant')) send({ type: 'agent', detail: 'opened' });
      return;
    }
    var href = a.getAttribute('href');
    var where = null;
    if (/^mailto:/.test(href)) where = 'email';
    else if (/linkedin\.com/.test(href)) where = 'linkedin';
    else if (/^https?:/.test(href) && a.host !== location.host) where = 'site: ' + a.hostname;
    else if (a.pathname.indexOf('/work/') === 0) where = 'case study: ' + a.pathname;
    else if (a.pathname === '/contact/') where = 'contact';
    else if (/-CV\.pdf$/.test(a.pathname)) where = 'cv';
    if (where) send({ type: 'click', detail: where });
  }, true);

  // ---- "See more" opened on an entry: which one ----
  document.addEventListener('toggle', function (e) {
    var d = e.target;
    if (!d.matches || !d.matches('details.entry-more') || !d.open) return;
    var entry = d.closest('.entry, li, article');
    var h = entry && entry.querySelector('h3, h4');
    send({ type: 'more', detail: h ? h.textContent.trim().replace(/\s+/g, ' ') : 'entry' });
  }, true);
})();
