/* /agentic/ (src/layouts/Agentic.astro): the workspace where the assistant's
   app is the main one. This is what that page does for it
   (assistant/app/host.ts), as assistant-host.js is the portfolio's.

   What differs from the portfolio: a page opens in the panel instead of
   taking the visitor away (follow), the chats are drawn in the rail, and
   there is nothing to close or to pick from, so neither is offered.

   The agents write and the visitor sends: the invitation is made here, in the
   browser, and goes nowhere until it is sent from their own email. */
(function () {
  var parts = document.querySelector('[data-parts]');
  if (!parts) return;
  var main = parts.querySelector('main');
  var panel = parts.querySelector('[data-panel-app]');
  var title = panel.querySelector('#panel-title');
  var full = panel.querySelector('[data-panel-full]');
  var frame = panel.querySelector('[data-panel-page]');
  var agents = Array.prototype.slice.call(panel.querySelectorAll('[data-agent]'));
  var opener = null;

  // Trusted Types (public/_headers): only the site's own icons.
  var iconPolicy = window.trustedTypes && window.trustedTypes.createPolicy
    ? window.trustedTypes.createPolicy('icons', { createHTML: function (s) { return s; } })
    : { createHTML: function (s) { return s; } };
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');

  // ---- the panel ----
  function isOpen() { return parts.getAttribute('data-panel') === 'open'; }
  // Narrow, the panel covers the content, which then waits, out of reach.
  function cover() { main.inert = isOpen() && getComputedStyle(panel).gridColumnStart === getComputedStyle(main).gridColumnStart; }
  new ResizeObserver(cover).observe(parts);
  function open(name) {
    if (!isOpen()) opener = document.activeElement;
    title.textContent = name;
    parts.setAttribute('data-panel', 'open');
    cover();
  }
  function close() {
    if (!isOpen()) return;
    var inside = panel.contains(document.activeElement);
    parts.removeAttribute('data-panel');
    cover();
    if (inside && opener && opener.isConnected) opener.focus({ preventScroll: true });
    opener = null;
  }
  // A page of the portfolio, with its own nav and content. It has no
  // assistant of its own there (site-init.js, "framed").
  function show(address) {
    agents.forEach(function (a) { a.hidden = true; });
    frame.hidden = false;
    full.hidden = false;
    full.href = address;
    if (frame.getAttribute('src') !== address) frame.setAttribute('src', address);
    open(frame.title || 'Portfolio');
  }
  function pageOf() { try { return frame.hidden || !isOpen() ? null : frame.contentDocument; } catch (e) { return null; } }
  frame.addEventListener('load', function () {
    var page = pageOf();
    if (!page || !page.title) return;
    // its name as the site gives it, and its address as the visitor moves on in it
    title.textContent = frame.title = page.title.split(' - ')[0];
    full.href = page.location.pathname + page.location.hash;
  });
  // The mode chosen out here is the page's in there too.
  function sameMode() {
    var page = pageOf(), scheme = document.documentElement.getAttribute('scheme');
    if (page) scheme ? page.documentElement.setAttribute('scheme', scheme) : page.documentElement.removeAttribute('scheme');
  }
  new MutationObserver(sameMode).observe(document.documentElement, { attributes: true, attributeFilter: ['scheme'] });
  function run(id) {
    var agent = agents.filter(function (a) { return a.getAttribute('data-agent') === id; })[0];
    if (!agent) return;
    agents.forEach(function (a) { a.hidden = a !== agent; });
    frame.hidden = full.hidden = true;
    open(agent.getAttribute('data-name'));
    var first = agent.querySelector('textarea, input');
    if (first && !window.matchMedia('(pointer: coarse)').matches) setTimeout(function () { first.focus({ preventScroll: true }); }, 50);
    else title.focus({ preventScroll: true });
  }
  panel.querySelector('[data-panel-close]').addEventListener('click', close);
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (controls && controls.escape()) return;   // the assistant's own dialog first
    close();
  });

  // ---- what the assistant may ask of this page (assistant/app/host.ts) ----
  var controls = null;
  window.AssistantHost = {
    element: document.getElementById('assistant'),
    ready: function (c) { controls = c; },
    host: {
      // The surface in front is what "this" means: the page in the panel, at
      // the section in view, or else Home.
      lookingAt: function () {
        var page = pageOf();
        if (!page) return { path: '/', heading: 'intro' };
        var heading = 'intro';
        page.querySelectorAll('main h2').forEach(function (h) {
          if (h.getBoundingClientRect().top <= 96) heading = h.textContent.trim().replace(/\s+/g, ' ');
        });
        return { path: page.location.pathname.replace(/\/?$/, '/'), heading: heading };
      },
      goTo: show,
      follow: function (href) { show(href); return true; },
      rail: parts.querySelector('[data-chats]'),
      recorded: function () { return !!(window.Visits && window.Visits.on); },
      html: function (svg) { return iconPolicy.createHTML(svg); },
    },
  };

  // ---- links of this site open in the panel ----
  main.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented || a.target || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (a.origin !== location.origin || a.closest('#assistant')) return;   // the assistant's own: follow, above
    e.preventDefault();
    show(a.pathname + a.hash);
  });
  main.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-agent-open]');
    if (b) run(b.getAttribute('data-agent-open'));
  });

  // ---- the nav: sections of Home, which a chat covers ----
  var links = Array.prototype.slice.call(parts.querySelectorAll('[data-sections] a'));
  function chatting() { var e = main.querySelector('.assistant-empty'); return !!e && e.hidden; }
  function here(link) { links.forEach(function (l) { l === link ? l.setAttribute('aria-current', 'location') : l.removeAttribute('aria-current'); }); }
  links.forEach(function (link) {
    link.addEventListener('click', function (e) {
      e.preventDefault();
      if (chatting() && controls) controls.newChat();   // the chat stays in the list
      requestAnimationFrame(function () {
        var to = link.hash === '#home' ? null : document.querySelector(link.hash);
        var top = to ? to.getBoundingClientRect().top - main.getBoundingClientRect().top + main.scrollTop - 16 : 0;
        main.scrollTo({ top: top, behavior: still.matches ? 'auto' : 'smooth' });
      });
    });
  });
  var queued = false;
  function mark() {
    queued = false;
    if (chatting()) return here(null);
    var line = main.getBoundingClientRect().top + main.clientHeight / 3, now = links[0];
    links.forEach(function (l) {
      var s = l.hash !== '#home' && document.querySelector(l.hash);
      if (s && s.getBoundingClientRect().top <= line) now = l;
    });
    if (main.scrollTop && main.scrollTop + main.clientHeight >= main.scrollHeight - 2) now = links[links.length - 1];
    here(now);
  }
  function soon() { if (!queued) { queued = true; requestAnimationFrame(mark); } }
  main.addEventListener('scroll', soon, { passive: true });
  new MutationObserver(soon).observe(document.getElementById('assistant'), { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden'] });

  // ---- agent: check the fit ----
  var fit = agents.filter(function (a) { return a.getAttribute('data-agent') === 'fit'; })[0];
  fit.addEventListener('submit', function (e) {
    e.preventDefault();
    var text = fit.querySelector('textarea').value.trim();
    if (!text || !controls) return;
    if (chatting()) controls.newChat();
    if (controls.ask('Check how Cristian fits this role:\n\n' + text.slice(0, 11000), 'check-fit') !== false) close();
  });

  // ---- agent: the invitation ----
  var invite = agents.filter(function (a) { return a.getAttribute('data-agent') === 'invite'; })[0];
  var KINDS = {
    call: { subject: 'A call', minutes: 30, line: 'I’d like to get to know you. Would a half-hour call work' },
    interview: { subject: 'An interview', minutes: 60, line: 'I’d like to invite you to an interview. Would an hour work' },
    offer: { subject: 'The offer', minutes: 30, line: 'We’ve seen enough: we’d like to make you an offer. Can we talk it through' },
  };
  var draft = invite.querySelector('[data-draft]'), email = invite.querySelector('[data-email]'), calendar = invite.querySelector('[data-calendar]');
  function value(id) { return document.getElementById('invite-' + id).value.trim(); }
  function invitation() {
    var kind = KINDS[invite.querySelector('[data-kind][aria-pressed="true"]').getAttribute('data-kind')];
    var name = value('name'), company = value('company'), when = value('when') ? new Date(value('when')) : null;
    if (when && isNaN(when)) when = null;
    var said = when ? ' on ' + new Intl.DateTimeFormat('en', { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }).format(when) : ' this week or next';
    var who = name || company ? 'I’m ' + (name || '…') + (company ? ' from ' + company : '') + '. ' : '';
    return {
      kind: kind, when: when,
      subject: kind.subject + (company ? ' with ' + company : ''),
      body: 'Hi Cristian,\n\n' + who + kind.line + said + '?' + (value('note') ? '\n\n' + value('note') : '') + '\n\nBest,\n' + (name || '…'),
    };
  }
  function write() {
    var i = invitation();
    draft.textContent = i.body;
    email.href = email.href.split('?')[0] + '?subject=' + encodeURIComponent(i.subject) + '&body=' + encodeURIComponent(i.body);
    calendar.disabled = !i.when;
  }
  invite.addEventListener('submit', function (e) { e.preventDefault(); });
  invite.addEventListener('input', write);
  invite.addEventListener('click', function (e) {
    var k = e.target.closest && e.target.closest('[data-kind]');
    if (!k) return;
    invite.querySelectorAll('[data-kind]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === k)); });
    write();
  });
  // A calendar file (RFC 5545), with me invited: opened, it asks to be sent.
  calendar.addEventListener('click', function () {
    var i = invitation();
    if (!i.when) return;
    var stamp = function (d) { return d.toISOString().replace(/[-:]|\.\d{3}/g, ''); };
    var text = function (s) { return s.replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n'); };
    var fold = function (l) { return l.replace(/(.{60})(?=.)/g, '$1\r\n '); };
    var to = email.href.replace(/^mailto:/, '').split('?')[0];
    var file = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//cristianserrano.ar//agentic//EN', 'BEGIN:VEVENT',
      'UID:' + Date.now() + '@cristianserrano.ar', 'DTSTAMP:' + stamp(new Date()),
      'DTSTART:' + stamp(i.when), 'DTEND:' + stamp(new Date(+i.when + i.kind.minutes * 60000)),
      'SUMMARY:' + text(i.subject + ': Cristian Serrano'), 'DESCRIPTION:' + text(i.body),
      'ATTENDEE;CN=Cristian Serrano;RSVP=TRUE:mailto:' + to, 'END:VEVENT', 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([file], { type: 'text/calendar' }));
    a.download = 'invitation.ics';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  });
  write();

  // ---- agent: your own ----
  panel.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-copy]');
    if (!b || !navigator.clipboard) return;
    navigator.clipboard.writeText(b.parentElement.querySelector('input').value).then(function () {
      b.setAttribute('aria-label', 'Copied');
      setTimeout(function () { b.setAttribute('aria-label', 'Copy'); }, 1500);
    });
  });
})();
