/* The portfolio's side of its assistant (WEB-36).

   The assistant is an app of its own (the package assistant), and this is what the
   page does for it, as assistant/app/host.ts lists: says what the visitor is
   looking at, takes them somewhere, follows its links, lets them point at a
   part of the page, and closes it. It also has what the assistant knows
   nothing of: the header's button, the shortcut keys, and the menu on
   selected text.

   It does not wait for the app: it runs at the end of the page, before the
   first paint. src/data/assistant-start.ts starts the app with
   window.AssistantHost when it arrives and hands back its controls (ready).
   Until then the first screen, drawn into the page, is looked after by
   assistant/app/waiting.js.

   It stays silent until the visitor opens it: nothing is said, stored or
   advanced while the assistant is closed. */
(function () {
  var d = document.documentElement;
  var app = document.getElementById('assistant');
  if (!app) return;
  var controls = null;   // the app's, once it has loaded
  var toggles = Array.prototype.slice.call(document.querySelectorAll('[data-assistant-toggle]'));
  var here = location.pathname.replace(/\/?$/, '/');
  function focusInput() {
    if (controls) return controls.focus();
    var input = app.querySelector('.assistant-prompt-input textarea');
    if (input) input.focus({ preventScroll: true });
  }

  // a length token of <html>, in px
  function rootPx(token) {
    var v = getComputedStyle(d).getPropertyValue(token).trim();
    return v.endsWith('rem') ? parseFloat(v) * parseFloat(getComputedStyle(d).fontSize) : parseFloat(v);
  }

  // Trusted Types (public/_headers): raw HTML only through this named
  // policy, and only for the site's own icons, never anything a visitor or
  // the model wrote. The assistant draws its icons through it.
  var iconPolicy = window.trustedTypes && window.trustedTypes.createPolicy
    ? window.trustedTypes.createPolicy('icons', { createHTML: function (s) { return s; } })
    : { createHTML: function (s) { return s; } };

  // ---- open / close ----
  // The workspace does it (csds/behaviour/workspace.js, loaded just before
  // this): the assistant asks, and says here what else changes with it.
  var space = window.Workspace;
  var phone = window.matchMedia('(max-width: 663px)');
  var touch = window.matchMedia('(pointer: coarse)');
  function isOpen() { return space.isOpen(); }
  function setOpen(open, from) { space.setOpen(open, from); }
  space.onChange(function (change) {
    toggles.forEach(function (t) { nameToggle(t, change.open); });
    if (change.open) {
      if (controls) controls.shown();   // its "jump to the end" button may be due
      // On touch screens focusing the box would pop up the keyboard
      // and shove everything again; there it waits for a tap.
      if (!touch.matches && !change.restored) focusInput();
    } else if (change.inside) {
      var back = change.from || toggles.filter(function (t) { return t.offsetParent; })[0];
      if (back) back.focus({ preventScroll: true });
    }
  });

  // What the visitor is looking at, for the AI: this page, and the section
  // heading (an h2 in <main>) at the top of the reading area right now.
  // The Worker looks the section's text up in its own index of the site
  // (scripts/site-index.mjs); only the path and the heading are sent.
  function lookingAt() {
    var line = space.line() + 40;
    var heading = 'intro';
    document.querySelectorAll('main h2').forEach(function (h) {
      if (h.getBoundingClientRect().top <= line) heading = h.textContent.trim().replace(/\s+/g, ' ');
    });
    return { path: here, heading: heading };
  }

  // The header's button says what it will do: "Ask AI" while the assistant is
  // closed, "Close AI" while it is open (its name is its tooltip).
  function nameToggle(t, open) {
    t.setAttribute('aria-expanded', String(open));
    t.setAttribute('aria-label', open ? 'Close AI' : 'Ask AI');
    shortcut(t, open ? KEYS.close : KEYS.ask);
  }

  // ---- shortcuts (components/shortcut.css) ----
  // ⌘K / Ctrl + K asks: it opens the assistant and puts the cursor in the
  // input (or only the cursor, if it is open). Escape closes it (below).
  // A control that has one shows its keys in its tooltip, in the
  // visitor's platform's notation, and names them with aria-keyshortcuts.
  // Only where there is a pointer that hovers: on touch there are no keys.
  var mac = /mac|iphone|ipad/i.test((navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '');
  var KEYS = {
    ask:   { show: mac ? '⌘K' : 'Ctrl + K', aria: mac ? 'Meta+K' : 'Control+K' },
    close: { show: 'Esc', aria: 'Escape' },
  };
  var keysShown = window.matchMedia('(hover: hover)').matches;
  function shortcut(control, keys) {
    if (!keysShown || !control) return;
    control.setAttribute('aria-keyshortcuts', keys.aria);
    control.setAttribute('data-shortcut', keys.show);   // tooltip.js draws them
  }
  document.addEventListener('keydown', function (e) {
    if (e.key.toLowerCase() !== 'k' || e.shiftKey || e.altKey || !(mac ? e.metaKey && !e.ctrlKey : e.ctrlKey && !e.metaKey)) return;
    e.preventDefault();
    if (!isOpen()) setOpen(true);
    focusInput();
  });
  toggles.forEach(function (t) {
    nameToggle(t, isOpen());
    t.addEventListener('click', function () { setOpen(!isOpen(), t); });
  });
  // The first screen's Close button, until the app has taken over.
  app.addEventListener('click', function (e) {
    if (!controls && e.target.closest && e.target.closest('[data-assistant-close]')) setOpen(false);
  });
  shortcut(app.querySelector('[data-assistant-close]'), KEYS.close);   // the first screen's

  // ---- taking the visitor somewhere: go links (the assistant's one action) ----
  // A place is a page, or a page's section by its heading: /#skills is
  // the heading "Skills" on Home (slug(), the same in worker/site.js).
  // Headings have no ids of their own, so the section is found by its
  // heading's words; a closed "Read more" around it is opened. On another
  // page the browser goes there and this finds the section on arrival.
  function slug(h) { return h.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function section(hash) {
    var want = decodeURIComponent(hash.replace(/^#/, ''));
    if (!want) return null;
    var byId = document.getElementById(want);
    var hs = document.querySelectorAll('main :is(h2, h3, h4)');
    for (var i = 0; i < hs.length; i++) if (slug(hs[i].textContent) === want) return hs[i];
    return byId;
  }
  function reveal(target) {
    space.letGo();   // the move replaces keeping the place
    for (var p = target.parentElement; p; p = p.parentElement) if (p.tagName === 'DETAILS') p.open = true;
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
  }
  function goTo(href) {
    var u = new URL(href, location.href);
    if (u.origin !== location.origin) return;
    // On a phone the assistant covers the page: close it, or the move happens
    // out of sight (and the next page would open with it covering again).
    if (phone.matches) setOpen(false);
    var samePage = u.pathname.replace(/\/?$/, '/') === location.pathname.replace(/\/?$/, '/');
    if (!samePage) { setTimeout(function () { location.assign(u.pathname + u.hash); }, 900); return; }   // a moment to read where
    var target = u.hash ? section(u.hash) : document.querySelector('main h1');
    if (target) reveal(target);
  }
  // Arriving with a section's address the browser could not find (no id):
  // find it by its heading.
  if (location.hash && !document.getElementById(decodeURIComponent(location.hash.slice(1)))) {
    var arrived = section(location.hash);
    if (arrived) requestAnimationFrame(function () { reveal(arrived); });
  }

  // ---- specimens: written answers, streamed as the AI's, for testing ----
  // The buttons on /assistant-patterns/ play one in a chat of its own,
  // never stored. The app plays it; nothing goes to the Worker.
  var specimens = {};
  try { specimens = JSON.parse(document.getElementById('assistant-data').textContent).specimens || {}; } catch (e) {}
  document.querySelectorAll('[data-assistant-specimen]').forEach(function (b) {
    b.addEventListener('click', function () {
      var s = specimens[b.getAttribute('data-assistant-specimen')];
      if (!s || !controls) return;
      setOpen(true, b);
      controls.play(s);
    });
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (controls && controls.escape()) return;   // the app's own innermost layer closes first
    if (isOpen()) setOpen(false);
  });

  // Pages kept out of search engines are not in the assistant's index:
  // nothing of them is sent with a question but what the visitor picks or
  // selects there, as its own text.
  var indexed = !document.querySelector('meta[name="robots"][content*="noindex"]');

  // ---- picking a part of the page (the target button in the input) ----
  // The visitor points at a part of the page to ask about it. What can be
  // picked is what the assistant's index knows: the top of the page, a
  // section (its h2), and inside one an article under its heading or a
  // figure with a caption. Only names are sent ({ heading, part }); the
  // Worker finds them in its own text of the page (the package assistant, server/).
  // While picking, <html picking> (assistant.css) and the part pointed at
  // carries data-pick-over. A click or Enter picks (with Shift, picks
  // and goes on); Escape, the button again, or a click anywhere else
  // ends it.
  //
  // Anything else can be picked too, and then goes as its own text, cut
  // short, since the index cannot look it up ({ kind, quote }): an earlier
  // answer, a control (a button or link outside the page's text, by its
  // name), and the parts of a page that is not indexed.
  var PICKABLE = 'main > header, main section, main article, main figure';
  var ANSWER = '#assistant .assistant-log li[data-from="assistant"]';
  var CONTROL = 'button, a[href], summary, [role="button"], [role="separator"][tabindex]';
  var QUOTED = 600;
  function other(node) {   // an answer or a control, or null
    if (!node || !node.closest) return null;
    var answer = node.closest(ANSWER);
    if (answer) return answer.querySelector('.assistant-md') ? answer : null;
    if (node.closest('main, [data-selection-menu]')) return null;
    var control = node.closest(CONTROL);
    return control && !control.hasAttribute('data-pick') && nameOf(control) ? control : null;
  }
  function nameOf(control) { return (control.getAttribute('aria-label') || textOf(control)).slice(0, 100); }
  function textOf(el) { return el ? el.textContent.trim().replace(/\s+/g, ' ') : ''; }
  function partOf(el) {
    var named = el.matches('figure') ? el.querySelector('figcaption') : el.querySelector('h3, h4');
    return textOf(named);
  }
  function pickable(node) {
    var out = other(node);
    if (out) return out;
    var el = node && node.closest ? node.closest(PICKABLE) : null;
    while (el) {
      var whole = el.matches('main > header') || !!el.querySelector('h2') || (el.matches('section') && !el.parentElement.closest('section'));
      if (whole || (!el.matches('section') && partOf(el))) return el;   // a section inside another is not a part of its own
      el = el.parentElement && el.parentElement.closest(PICKABLE);
    }
    return null;
  }
  function naming(el) {   // (not "describe": the resizer below has one)
    var cut = function (t) { return t.length > QUOTED ? t.slice(0, QUOTED) + '…' : t; };
    // as read, not as in the markup: innerText keeps the breaks between blocks
    var readable = function (x) { return x ? (x.innerText || x.textContent).trim().replace(/\s+/g, ' ') : ''; };
    if (el.matches(ANSWER)) {
      var said = readable(el.querySelector('.assistant-md'));
      return { heading: '', part: '', kind: 'answer', label: said, quote: cut(said) };
    }
    if (!el.closest('main')) {
      var where = el.closest('#assistant') ? 'in the assistant' : 'in the site\u2019s header';
      return { heading: '', part: '', kind: 'control', label: nameOf(el), quote: '\u201c' + nameOf(el) + '\u201d, ' + where };
    }
    if (!indexed) {
      var title = textOf(el.matches('figure') ? el.querySelector('figcaption') : el.querySelector('h1, h2, h3, h4'));
      return { heading: '', part: '', kind: 'part', label: title || textOf(el).slice(0, 60), quote: cut(readable(el)) };
    }
    var heads = Array.prototype.slice.call(document.querySelectorAll('main h2'));
    var own = heads.filter(function (h) { return el.contains(h); })[0];
    var before = heads.filter(function (h) { return h.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING; }).pop();
    var heading = own ? textOf(own) : before ? textOf(before) : 'intro';
    var part = own || el.matches('main > header, section') ? '' : partOf(el).slice(0, 300);
    return { heading: heading, part: part, label: part || (heading !== 'intro' ? heading : textOf(document.querySelector('main h1'))) };
  }
  var picking = null;
  function pointAt(el) {
    var was = document.querySelector('[data-pick-over]');
    if (was === el) return;
    if (was) was.removeAttribute('data-pick-over');
    if (el) el.setAttribute('data-pick-over', '');
  }
  function endPick(el, how) {
    if (!picking) return;
    var p = picking; picking = null;
    d.removeAttribute('picking'); pointAt(null);
    document.removeEventListener('pointermove', p.move, true);
    document.removeEventListener('focusin', p.move, true);
    document.removeEventListener('click', p.click, true);
    document.removeEventListener('keydown', p.key, true);
    p.tabbed.forEach(function (t) { t.removeAttribute('tabindex'); });
    p.done(el ? naming(el) : null, how);
  }
  // done(found, how): found is { heading, part, label } or null; how is
  // "escape" when the visitor pressed it, and "more" when they picked
  // with Shift held: that part is taken and the picking goes on, so
  // several can be picked in one go. byKeyboard: the button was
  // pressed with a key, so the first part in view takes the focus.
  function pick(done, byKeyboard) {
    if (picking) { endPick(null); return; }
    var parts = Array.prototype.filter.call(document.querySelectorAll(PICKABLE + ', ' + ANSWER), function (el) { return pickable(el) === el; });
    picking = {
      done: done,
      // every part can take the focus while picking, so Tab moves through them
      tabbed: parts.filter(function (el) { return !el.hasAttribute('tabindex'); }),
      move: function (e) { pointAt(pickable(e.target)); },
      click: function (e) {
        if (e.target.closest && e.target.closest('[data-pick]')) return;   // the button itself ends it
        var el = pickable(e.target);
        if (el) { e.preventDefault(); e.stopPropagation(); }
        if (el && e.shiftKey) picking.done(naming(el), 'more'); else endPick(el);
      },
      key: function (e) {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); endPick(null, 'escape'); return; }
        if ((e.key === 'Enter' || e.key === ' ') && (parts.indexOf(e.target) !== -1 || other(e.target) === e.target)) {
          e.preventDefault(); e.stopPropagation();
          if (e.shiftKey) picking.done(naming(e.target), 'more'); else endPick(e.target);
        }
      },
    };
    picking.tabbed.forEach(function (el) { el.setAttribute('tabindex', '0'); });
    d.setAttribute('picking', '');
    document.addEventListener('pointermove', picking.move, true);
    document.addEventListener('focusin', picking.move, true);
    document.addEventListener('click', picking.click, true);
    document.addEventListener('keydown', picking.key, true);
    if (byKeyboard) {
      var top = space.line();
      var first = parts.filter(function (el) { return el.getBoundingClientRect().bottom > top + 40; })[0] || parts[0];
      if (first) first.focus({ preventScroll: true });
    }
  }


  // ---- the selection's menu ----
  // Selected text of the page, or of an answer, gets a small menu at its
  // start: Copy, and "Ask about this", which hands the text to the app
  // (controls.quote) to go with the next question as a
  // chip. It shows when the selecting ends, never while dragging, and not
  // on phones, which have their own menu for selected text.
  var menu = document.querySelector('[data-selection-menu]');
  if (menu) (function () {
    var QUOTE = 600;   // characters of a selection that go along (the Worker cuts there too)
    var copy = menu.querySelector('[data-selection-copy]'), askIt = menu.querySelector('[data-selection-ask]');
    var copyLabel = copy.querySelector('span'), askLabel = askIt.querySelector('span');
    var said = { copy: copyLabel.textContent, ask: askLabel.textContent }, text = '';
    var inside = function (node) {
      var el = node && (node.nodeType === 1 ? node : node.parentElement);
      return el && el.closest ? el.closest('main, #assistant .assistant-md') : null;
    };
    var hide = function () { menu.removeAttribute('data-open'); };
    var show = function () {
      var sel = window.getSelection();
      if (phone.matches || picking || !sel || sel.isCollapsed || !sel.rangeCount) return hide();
      var where = inside(sel.anchorNode);
      if (!where || where !== inside(sel.focusNode)) return hide();
      text = sel.toString().replace(/\s+/g, ' ').trim();
      if (text.length < 2) return hide();
      var rects = sel.getRangeAt(0).getClientRects(), first = rects[0], last = rects[rects.length - 1];
      if (!first) return hide();
      copyLabel.textContent = said.copy;
      // no room for another piece of context: the button says so
      var full = controls && controls.full(), room = !full;
      askIt.hidden = !controls;
      askIt.setAttribute('aria-disabled', room ? 'false' : 'true');
      askLabel.textContent = full || said.ask;
      // above the selection's first line, from its start; under its last
      // line when there is no room above; always inside the window
      var gap = rootPx('--space-2'), w = menu.offsetWidth, h = menu.offsetHeight;
      var top = first.top - h - gap;
      if (top < gap) top = last.bottom + gap;
      menu.style.top = Math.max(gap, Math.min(top, window.innerHeight - h - gap)) + 'px';   // CSSOM: CSP-safe
      menu.style.left = Math.max(gap, Math.min(first.left, window.innerWidth - w - gap)) + 'px';
      menu.setAttribute('data-open', '');
    };
    var soon = function () { setTimeout(show, 0); };   // after the browser has settled the selection
    document.addEventListener('pointerup', function (e) { if (!menu.contains(e.target)) soon(); });
    document.addEventListener('keyup', function (e) { if (e.shiftKey || e.key === 'Shift') soon(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(); });
    document.addEventListener('selectionchange', function () {
      var sel = window.getSelection();
      if (!sel || sel.isCollapsed) hide();
    });
    document.addEventListener('scroll', hide, true);
    window.addEventListener('resize', hide);
    // pressing the menu must not drop the selection it is about
    menu.addEventListener('pointerdown', function (e) { e.preventDefault(); });
    copy.addEventListener('click', function () {
      if (!navigator.clipboard) return hide();
      navigator.clipboard.writeText(window.getSelection().toString()).then(function () {
        copyLabel.textContent = 'Copied';
        setTimeout(hide, 900);
      }, hide);
    });
    askIt.addEventListener('click', function () {
      if (askIt.getAttribute('aria-disabled') === 'true' || !controls) return;
      var quote = text.length > QUOTE ? text.slice(0, QUOTE) + '…' : text;
      hide();
      window.getSelection().removeAllRanges();
      if (!isOpen()) setOpen(true);
      controls.quote(quote);
    });
  })();

  // ---- what the assistant may ask of this page (assistant/app/host.ts) ----
  window.AssistantHost = {
    element: app,
    ready: function (c) { controls = c; },
    host: {
      // A page kept out of search engines is not in the assistant's index.
      lookingAt: function () { return indexed ? lookingAt() : null; },
      goTo: goTo,
      // A go link on this page: the move again. Any other, on a phone, where
      // the assistant covers the page: it slides away first, then the page goes.
      follow: function (href, link) {
        var u = new URL(href, location.href);
        if (link.go && u.pathname.replace(/\/?$/, '/') === here) { goTo(href); return true; }
        if (!phone.matches || !isOpen()) return false;
        setOpen(false);
        setTimeout(function () { location.assign(href); }, space.ms());
        return true;
      },
      pick: pick,
      close: function () { setOpen(false); },
      closeKeys: keysShown ? KEYS.close : undefined,
      recorded: function () { return !!(window.Visits && window.Visits.on); },
      html: function (svg) { return iconPolicy.createHTML(svg); },
    },
  };

  // ---- start the app now ----
  // Its tag in the head is deferred, so it would wait its turn behind the
  // page's other scripts. With a chat open the assistant stood empty meanwhile.
  // Asking for the same module here runs it as soon as it is in, which
  // from the cache is at once; the tag then finds it already run.
  var chat = document.querySelector('script[type="module"][src*="Layout.astro"]');
  if (chat) import(chat.src).catch(function () {});   // the tag is still there to try
})();
