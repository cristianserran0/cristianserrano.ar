/* The assistant (assistant panel).

   It stays silent until the visitor opens it: nothing is said, stored or
   advanced while the panel is closed.

   Every question, typed or picked from the blank state, goes to the AI
   (worker/index.js, through guide-ai.js). The answers written here are
   only what it falls back on when the AI cannot be reached or the day's
   free allowance is used up. It knows which room the visitor is in (the
   #guide-data JSON block, written by Layout.astro from src/data/pieces.ts).
   Chats follow the visitor from page to page for the session
   (sessionStorage); "Keep this chat" also keeps one for next time
   (localStorage). The title in the header is the open chat's, and lists
   the others, with New chat last.

   All text is inserted with textContent, never as HTML, so nothing typed
   into the box can inject markup. */
(function () {
  var d = document.documentElement;
  var panel = document.getElementById('assistant');
  if (!panel) return;
  // EXPERIMENT "assistant" (WEB-24): with React chosen, the chat inside the
  // panel is the React app in src/assistant/, which replaces the panel's
  // content. This file still runs the panel itself -- open and close, the
  // reader's place, its size, the shortcuts -- and offers that to the app
  // as window.AssistantShell (filled in below). The app may set
  // shell.focusInput and shell.escape.
  var REACT = d.getAttribute('experiment-assistant') === 'react';
  var shell = window.AssistantShell = {};
  function focusInput() { if (shell.focusInput) shell.focusInput(); else input.focus({ preventScroll: true }); }
  var toggles = Array.prototype.slice.call(document.querySelectorAll('[data-assistant-toggle]'));
  var closeBtn = panel.querySelector('[data-assistant-close]');
  var clearBtn = panel.querySelector('[data-assistant-clear]');
  var log = panel.querySelector('.assistant-log');
  var form = panel.querySelector('.assistant-composer');
  var input = form.querySelector('textarea');
  var PLACEHOLDER = input.placeholder;   // after the first question (updateEmpty)
  var send = form.querySelector('[type="submit"]');
  var feedback = panel.querySelector('[data-feedback]');

  // ---- the scroll model ----
  // The newest question is pinned to the TOP and the reply grows down into
  // empty space below it, so the view never moves while an answer streams
  // and the answer appears where the eyes already are. (Sticking to the
  // bottom instead nudges the view on every word and pushes the start of
  // the answer out of reach -- don't bring it back.)
  //   send:      a full panel height of trailing space, then snap the
  //              question to the top (two frames: commit, then paint).
  //   done:      settle the space -- just enough to keep the question at
  //              the top of a short reply, or a resting tail under a long one.
  //   the visitor scrolls during a turn: hands off until their next send.
  // Scrolling is set on the log itself, never with scrollIntoView(), which
  // would also scroll the page panel behind the guide.
  var JUMP_SLACK = 24;   // px the latest message may hide before "jump" shows
  var spacer = document.createElement('li');
  spacer.className = 'assistant-spacer';
  spacer.setAttribute('aria-hidden', 'true');
  log.appendChild(spacer);
  var jump = panel.querySelector('.assistant-jump');
  var userScrolled = false;

  function restSpace() {
    var v = getComputedStyle(log).getPropertyValue('--chat-rest-space').trim();
    return parseFloat(v) * (v.endsWith('rem') ? parseFloat(getComputedStyle(document.documentElement).fontSize) : 1);
  }
  function scrollPad() { return parseFloat(getComputedStyle(log).scrollPaddingTop) || 0; }
  function setSpacer(h) { spacer.style.height = Math.max(0, Math.round(h)) + 'px'; }   // CSSOM: CSP-safe
  // A node's top inside the scrolled content, from rect differences (not
  // offsetTop, which depends on the offset parent).
  function topInLog(node) { return node.getBoundingClientRect().top - log.getBoundingClientRect().top + log.scrollTop - scrollPad(); }
  function contentEnd() { return log.scrollHeight - spacer.offsetHeight; }
  function lastQuestion() { var u = log.querySelectorAll('[data-from="user"]'); return u[u.length - 1]; }
  function scrollLog(top, smooth) { log.scrollTo({ top: Math.max(0, top), behavior: smooth ? 'smooth' : 'auto' }); }

  function pin(node) {
    userScrolled = false;
    setSpacer(log.clientHeight);
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        if (!userScrolled && node.isConnected) scrollLog(topInLog(node));   // snap, never smooth: content is about to move
        updateJump();
      });
    });
  }
  function settle(anchor) {
    anchor = anchor && anchor.isConnected ? anchor : lastQuestion();
    if (!anchor) { setSpacer(restSpace()); updateJump(); return; }
    var at = topInLog(anchor), end = contentEnd();
    var overflows = end - at >= log.clientHeight;
    setSpacer(overflows ? restSpace() : Math.max(restSpace(), at + log.clientHeight - end));
    if (!userScrolled) scrollLog(at);       // re-pin; a visitor who scrolled is left where they are
    updateJump();
  }

  // Any scroll by the visitor wins for the rest of the turn.
  ['wheel', 'touchmove', 'keydown', 'pointerdown'].forEach(function (type) {
    log.addEventListener(type, function () { userScrolled = true; }, { passive: true });
  });

  // Jump to latest: only while the latest message hides more than
  // JUMP_SLACK below the fold. Measured on the last real message, never the
  // spacer (always below the fold, it would keep the button on forever).
  // Also the edge fades: the top one while anything is scrolled away above,
  // the bottom one while the latest message runs past the bottom (1px,
  // tighter than the jump button's 24).
  var thread = log.parentNode;
  function updateJump() {
    var last = spacer.previousElementSibling;
    var below = last ? last.getBoundingClientRect().bottom - log.getBoundingClientRect().bottom : 0;
    jump.hidden = !last || below <= JUMP_SLACK;
    thread.toggleAttribute('data-above', log.scrollTop > 0);
    thread.toggleAttribute('data-below', below > 1);
  }
  var jumpFrame = 0;
  function updateJumpSoon() { cancelAnimationFrame(jumpFrame); jumpFrame = requestAnimationFrame(updateJump); }
  log.addEventListener('scroll', updateJumpSoon, { passive: true });
  jump.addEventListener('click', function () {
    userScrolled = true;                    // the visitor has taken over
    var last = spacer.previousElementSibling;
    if (last) scrollLog(topInLog(last) + scrollPad() + last.offsetHeight + restSpace() - log.clientHeight, true);
  });

  function store(area, k, v) { try { v === null ? area.removeItem(k) : area.setItem(k, v); } catch (e) {} }
  function read(area, k) { try { return area.getItem(k); } catch (e) { return null; } }
  var local = window.localStorage, session = window.sessionStorage;

  var data = { room: { kind: 'other' }, pieces: [] };
  try { data = JSON.parse(document.getElementById('guide-data').textContent); } catch (e) {}
  var room = data.room, pieces = data.pieces;
  var here = location.pathname.replace(/\/?$/, '/');

  function byCategory(re) { return pieces.filter(function (p) { return re.test(p.category); }); }
  // "A, B and C"
  function listed(words) {   // a, b, and c (two: a and b)
    if (words.length < 3) return words.join(' and ');
    return words.slice(0, -1).join(', ') + ', and ' + words[words.length - 1];
  }
  function client(p) { return p.client.replace(/^Globant \+ /, ''); }

  // ---- the topics offered before the first question ----
  // On a case study, two about that piece; anywhere else, three about
  // Cristian -- his positioning, "Design Systems and AI", and leading
  // teams. A card shows the topic; its question is what gets asked.
  var Q_SPECIAL = 'What’s special about this one?';
  var Q_ROLE = 'What was his role?';
  var Q_NOW = 'What is Cristian doing now?';
  var Q_AI = 'What has Cristian designed with AI?';
  var Q_SYSTEMS = 'Where has Cristian built design systems?';
  var Q_LED = 'Where has Cristian led design teams?';
  var STARTERS = [Q_AI, Q_SYSTEMS, Q_LED];
  // (this site has a design system too, but it is no client's)
  var systems = byCategory(/design system/i).filter(function (p) { return p.slug !== 'this-site'; });
  var led = byCategory(/leadership|operations/i);

  // ---- offline answers, in priority order ----
  // Only used when the AI cannot answer (see offline()): full sentences,
  // from the same facts the pages state.
  // Written as markdown, like the AI's answers, so they read the same:
  // the answer first, a list when there are several things, the facts to
  // catch in bold, and the page with the full story linked in the text
  // (a case study linked becomes a card under the answer).
  // A list of case studies: linked in the list when there are more than
  // the three cards an answer shows; otherwise named, with the cards
  // (see: their pages) as the way in -- not the same link twice.
  function pieceList(list) {
    var linked = list.length > 3;
    return list.map(function (p) { return '- ' + (linked ? '[' + p.title + '](' + p.href + ')' : '**' + p.title + '**') + ', ' + client(p); }).join('\n');
  }
  function pages(list) { return list.length > 3 ? null : list.map(function (p) { return p.href; }); }
  var NOW = { read: '/',
    md: 'Cristian is **Head of Design at JustRelate**, in Munich, since December 2024, and is **looking for his next role**. There he:\n\n' +
        '- **Built and led the design team**, reporting directly to the CEO\n' +
        '- **Envisioned one platform** around JR Home\n' +
        '- **Led JR Coworker**, a multi-level AI assistant, from the website through the platform into each product\n\n' +
        'The rest is in his [CV](/).' };
  var AI = { read: '/',
    md: 'Two things: one at work, and the one you are using now.\n\n' +
        '- **JR Coworker**, at JustRelate: a multi-level AI assistant that helps people from the website, through the platform, and into each product.\n' +
        '- **This assistant**: it answers from the site’s own text, on a free AI model, and shows what it read.\n\n' +
        'How the assistant is made is in [This site](/work/this-site/).' };
  var ANSWERS = [
    { match: /\b(site|token|tokens|css|styleguide|code|stack|guide|agent|assistant)\b/i, read: '/work/this-site/',
      md: 'Cristian designed this site as a **small product**:\n\n' +
          '- **One token source** for colour, type, space, and effects; a build check fails on any value set anywhere else.\n' +
          '- **The markup says what things are**; the styles decide how they look.\n' +
          '- **This assistant** answers from the site’s own text, on a free AI model.\n\n' +
          'The full story is in [This site](/work/this-site/).' },
    { match: /\b(justrelate|coworker|head of design|current|currently|now)\b/i, read: NOW.read, md: NOW.md },
    { match: /\b(work|project|projects|case|portfolio|design system|design systems|kaia|openbank|google)\b/i, read: '/',
      md: 'Cristian’s featured work, each with its own case study:\n\n' + pieceList(pieces), see: pages(pieces), cards: pieces.length <= 3 },
    { match: /\b(contact|email|mail|hire|linkedin|reach|talk)\b/i, read: '/contact/',
      md: 'The quickest way to reach Cristian is **LinkedIn**; **email** works too. Both are on [Contact](/contact/).' },
    { match: /\b(cv|resume|career|experience|years|skills|background|who|what does|about)\b/i, read: '/',
      md: 'Cristian is a product designer with **17+ years** of experience.\n\n' +
          '- **Focus**: product design, design systems, and design leadership\n' +
          '- **Background**: visual and UI design\n' +
          '- **Before JustRelate**: the Kinetic Design System at Kaia Health, and Google, Disney, and Openbank through Globant\n\n' +
          'The rest is in his [CV](/).' },
  ];
  var FALLBACK = 'Without the AI I only know a few things: Cristian’s work, his CV, how to contact him, and how this site is built. These I can answer:';

  // The blank state: a question, no greeting (the page has already said
  // hello), and this room's questions as cards (q is what gets asked). A card is the
  // question alone: a line under it would give the answer away.
  function blankState() {
    if (room.kind === 'piece') {
      return { title: 'Curious about ' + room.title + '?', options: [
        { q: Q_SPECIAL, title: 'Why it matters', icon: 'sparkle' },
        { q: Q_ROLE, title: 'His role', icon: 'person' },
      ] };
    }
    return {
      title: 'What would you like to know?',
      options: [
        { q: Q_AI, title: 'AI products', icon: 'sparkle' },
        { q: Q_SYSTEMS, title: 'Design systems', icon: 'layers' },
        { q: Q_LED, title: 'Leading teams', icon: 'people' },
      ],
    };
  }
  // Icons. The site's set (Solar) is handed over as data in #guide-data
  // (Layout.astro); the guide's own four-point star is drawn here.
  var SET = (data && data.icons) || {};
  var NAMES = { person: 'about', arrow: 'arrow-right', layers: 'layers', people: 'people' };
  var STAR = 'M8 2.25Q9.5 6.5 13.75 8 9.5 9.5 8 13.75 6.5 9.5 2.25 8 6.5 6.5 8 2.25Z';
  var SVGNS = 'http://www.w3.org/2000/svg';
  // one of the set's icons; `twin` adds its filled drawing, which the styles
  // show while the icon's button is pressed (styles/components/icon.css)
  // Trusted Types (public/_headers): raw HTML only through this named
  // policy, and only for these drawings -- the site's own icons, handed
  // over in the page's own data, never anything a visitor or the model wrote.
  var iconPolicy = window.trustedTypes && window.trustedTypes.createPolicy
    ? window.trustedTypes.createPolicy('icons', { createHTML: function (s) { return s; } })
    : { createHTML: function (s) { return s; } };
  function setIcon(key, twin) {
    var svg = document.createElementNS(SVGNS, 'svg'), d = SET[key] || {};
    svg.setAttribute('class', 'icon'); svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true');
    if (/^(arrow|chevron)-/.test(key)) svg.setAttribute('data-angular', '');
    svg.innerHTML = iconPolicy.createHTML(twin && d.filled
      ? '<g class="icon-outline">' + d.outline + '</g><g class="icon-filled">' + d.filled + '</g>'
      : (d.outline || ''));
    return svg;
  }
  function icon(name) {
    if (name !== 'sparkle') return setIcon(NAMES[name] || name);
    var svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('viewBox', '0 0 16 16'); svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('fill', 'none'); svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.4'); svg.setAttribute('stroke-linejoin', 'round');
    var p = document.createElementNS(SVGNS, 'path');
    p.setAttribute('d', STAR); svg.appendChild(p);
    return svg;
  }

  // What the assistant can say without the AI.
  function answer(q) {
    var t = q.trim();
    if (room.kind === 'piece') {
      if (t === Q_SPECIAL) return { md: room.label };
      if (t === Q_ROLE || /\b(role|team|time|how long|platform)/i.test(t))
        return { md: 'On ' + room.title + ', Cristian’s role was **' + room.facts.role + '**.\n\n' +
          (room.facts.time ? '- **Time on it**: ' + room.facts.time + '\n' : '') + '- **Platforms**: ' + room.facts.platforms };
    }
    if (t === Q_NOW) return NOW;
    if (t === Q_AI) return AI;
    if (t === Q_SYSTEMS && systems.length) return { read: '/', md: 'Cristian has built design systems **from the ground up** at ' + listed(systems.map(client).map(function (c) { return '**' + c + '**'; })) + ':\n\n' + pieceList(systems), see: pages(systems) };
    if (t === Q_LED && led.length) return { read: '/', md: 'Where Cristian **led teams** and set up how design works:\n\n' + pieceList(led), see: pages(led) };
    for (var i = 0; i < ANSWERS.length; i++) if (ANSWERS[i].match.test(t)) {
      var a = ANSWERS[i]; return { read: a.read, md: a.md, see: a.see, cards: a.cards };
    }
    return { md: FALLBACK, suggestions: STARTERS };
  }

  // ---- chats ----
  // A chat is { id, kept, updated, messages }. Every chat of the visit is
  // in sessionStorage; the kept ones also in localStorage, for the next
  // visit. The open one is `chat`; until its first question it is in no
  // list, so an empty chat is never listed. Its id also groups its
  // questions on /stats/.
  var MAX_CHATS = 20;
  function parse(v) { try { return JSON.parse(v); } catch (e) { return null; } }
  function blankChat(specimen) {
    return { id: newId() || 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2), kept: false, updated: 0, messages: [], specimen: !!specimen };
  }
  var chats = parse(read(session, 'agent-chats')) || [];
  (parse(read(local, 'agent-kept')) || []).forEach(function (c) {
    if (!chats.some(function (o) { return o.id === c.id; })) chats.push(c);
  });
  // The one-chat version stored a single conversation: it becomes a chat.
  // (Older still, it also stored room greetings and tour stops: dropped.)
  var oldLog = parse(read(local, 'assistant-transcript') || read(session, 'guide-log'));
  if (oldLog && oldLog.length) {
    var oldMessages = oldLog.filter(function (m) { return !m.room && !m.stop; });
    if (oldMessages.length) chats.push({ id: read(session, 'guide-chat') || read(local, 'assistant-chat') || blankChat().id,
      kept: !!read(local, 'assistant-transcript'), updated: Date.now(), messages: oldMessages });
  }
  ['assistant-transcript', 'assistant-chat'].forEach(function (k) { store(local, k, null); });
  ['guide-log', 'guide-chat'].forEach(function (k) { store(session, k, null); });
  // In the order the visitor left them: newest first, unless rearranged.
  chats = chats.filter(function (c) { return c && c.messages && c.messages.length; });
  var current = read(session, 'agent-current');
  var chat = chats.filter(function (c) { return c.id === current; })[0] || chats[0] || blankChat();
  var transcript = chat.messages;

  // A chat's title is its first question, as asked; "New chat" until then.
  function titleOf(c) {
    var q = c.messages.filter(function (m) { return m.from === 'user'; })[0];
    if (q && q.text && q.text[0]) return q.text[0].replace(/\s+/g, ' ').trim();
    return q && q.image ? 'Screenshot' : 'New chat';
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  // ---- what the assistant did: the step line above an answer ----
  // Written answers name a page by its path; the Worker sends names.
  var PAGE_NAMES = { '/': 'Home', '/about/': 'About', '/contact/': 'Contact', '/work/this-site/': 'This site' };
  function readNames(r) {
    if (typeof r === 'string') return PAGE_NAMES[r] || r;
    return listed(r.map(function (p) { return p.title; }).filter(Boolean));
  }

  // ---- cards: a case study the answer links to, as a card under it ----
  // Found in the answer's own links, in order, at most three; never the
  // page the visitor is on.
  function cardsFor(md) {
    var found = [], re = /\]\((\/work\/[^)\s#?]+?)\/?\)/g, m;
    while ((m = re.exec(md)) && found.length < 3) {
      var path = m[1] + '/';
      var p = pieces.filter(function (x) { return x.href === path; })[0];
      if (p && path !== here && found.indexOf(p) < 0) found.push(p);
    }
    if (!found.length) return null;
    var ul = el('ul', 'assistant-cards');
    found.forEach(function (p) {
      var a = el('a'); a.href = p.href;
      if (p.thumb) { var img = el('img'); img.src = p.thumb; img.alt = ''; img.width = 48; img.height = 48; a.appendChild(img); }
      var t = el('span'); t.appendChild(el('strong', null, p.title)); t.appendChild(el('span', null, client(p))); a.appendChild(t);
      a.appendChild(setIcon('arrow-right'));
      var li = el('li'); li.appendChild(a); ul.appendChild(li);
    });
    return ul;
  }

  function render(m) {
    var li = el('li');
    li.setAttribute('data-from', m.from);
    if (m.read && (typeof m.read === 'string' || m.read.length)) li.appendChild(el('p', 'assistant-step', 'Read ' + readNames(m.read)));
    if (m.md !== undefined) {
      var body = el('div', 'assistant-md');
      if (window.GuideAI) window.GuideAI.renderMarkdown(body, m.md);
      else m.md.split(/\n\n+/).forEach(function (b) { body.appendChild(el('p', null, b.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*`]|^- /gm, ''))); });
      li.appendChild(body);
      // cards for the case studies linked in the answer, or named in it
      // (see); none for a list that links every one already (cards: false)
      var cards = m.cards === false ? null : cardsFor(m.md + (m.see || []).map(function (h) { return ' [](' + h + ')'; }).join(''));
      if (cards) li.appendChild(cards);
    }
    if (m.image) { var shotImg = el('img', 'assistant-shot'); shotImg.src = m.image; shotImg.alt = 'Pasted screenshot'; li.appendChild(shotImg); }
    (m.text || []).forEach(function (t) {
      // What the visitor wrote keeps its shape: its line breaks (the
      // stylesheet keeps them), and **bold**, *italic* and `code` are
      // shown as such. Still built from text nodes, never as HTML.
      if (m.from === 'user' && window.GuideAI && window.GuideAI.renderInline) {
        var p = el('p'); window.GuideAI.renderInline(p, t); li.appendChild(p);
      } else li.appendChild(el('p', null, t));
    });
    if (m.links) {
      var ul = el('ul', 'assistant-links');
      m.links.forEach(function (l) { var a = el('a', null, l[0]); a.href = l[1]; var i = el('li'); i.appendChild(a); ul.appendChild(i); });
      li.appendChild(ul);
    }
    if (m.suggestions && m.suggestions.length) {
      var s = el('ul', 'assistant-suggestions');
      m.suggestions.forEach(function (q) {
        var b = el('button', null, q); b.type = 'button';
        b.addEventListener('click', function () { ask(q); });
        var i = el('li'); i.appendChild(b); s.appendChild(i);
      });
      li.appendChild(s);
    }
    if (m.went) {
      // what the assistant did, after what it said: "Went to Skills ›", a link
      // to go again (and the move itself, the first time: streamAnswer)
      var w = el('p', 'assistant-step');
      var wa = el('a', null, 'Went to ' + m.went.name); wa.href = m.went.href; wa.setAttribute('data-go', '');
      w.appendChild(wa); li.appendChild(w);
    }
    if (m.rateable) li.appendChild(rating(m, li));
    log.insertBefore(li, spacer);
    updateEmpty();
    return li;
  }

  function say(m) {
    m.from = m.from || 'assistant';
    transcript.push(m);
    transcript = transcript.slice(-40);
    var li = render(m);
    persist();
    return li;
  }

  // ---- rating an answer ----
  var SVG = 'http://www.w3.org/2000/svg';
  function thumb(way) { return setIcon(way === 'down' ? 'dislike' : 'like', true); }
  // Under an answer: Copy, then the rating. Copy puts the answer on the
  // clipboard as it reads -- formatted (bold, lists, links made absolute)
  // for apps that take it, plain text for the rest -- and says "Copied"
  // for a moment.
  function plainOf(m) {
    if (m.md === undefined) return (m.text || []).join('\n\n');
    return m.md
      .replace(/\[([^\]]*)\]\((?:go:)?([^)\s]+)\)/g, function (all, t, u) { return t + ' (' + new URL(u, location.origin).href + ')'; })
      .replace(/\*\*([^*]+)\*\*|\*([^*\n]+)\*/g, '$1$2')
      .replace(/^(\s*)[*•]\s+/gm, '$1- ')
      .trim();
  }
  function copyButton(m, li) {
    var b = el('button', 'button'); b.type = 'button';
    b.setAttribute('data-type', 'ghost'); b.setAttribute('data-size', 'xs');
    b.setAttribute('data-has-text', 'false'); b.setAttribute('data-tooltip', 'start');
    b.setAttribute('aria-label', 'Copy');
    b.appendChild(setIcon('copy', true));
    var back = 0;
    b.addEventListener('click', function () {
      var parts = Array.prototype.filter.call(li.children, function (n) { return n.matches('.assistant-md, p:not(.assistant-step), .assistant-links'); });
      var box = el('div');
      parts.forEach(function (n) { box.appendChild(n.cloneNode(true)); });
      box.querySelectorAll('a[href]').forEach(function (a) { a.setAttribute('href', a.href); });   // absolute, to work anywhere
      var plain = plainOf(m);
      var done = function () {
        b.setAttribute('aria-label', 'Copied');
        b.replaceChild(setIcon('success'), b.firstChild);
        clearTimeout(back);
        back = setTimeout(function () { b.setAttribute('aria-label', 'Copy'); b.replaceChild(setIcon('copy', true), b.firstChild); }, 1500);
      };
      var rich = window.ClipboardItem && navigator.clipboard.write
        ? navigator.clipboard.write([new ClipboardItem({
            'text/plain': new Blob([plain], { type: 'text/plain' }),
            'text/html': new Blob([box.innerHTML], { type: 'text/html' }) })])
        : Promise.reject();
      rich.catch(function () { return navigator.clipboard.writeText(plain); }).then(done, function () {});
    });
    return b;
  }
  function rating(m, li) {
    var row = el('div', 'assistant-rating');
    if (li) row.appendChild(copyButton(m, li));
    var g = el('div');
    g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'Rate this answer');
    row.appendChild(g);
    [['up', 'Helpful'], ['down', 'Not helpful']].forEach(function (r) {
      var b = el('button', 'button'); b.type = 'button';
      b.setAttribute('data-type', 'ghost'); b.setAttribute('data-size', 'xs');
      b.setAttribute('data-has-text', 'false'); b.setAttribute('data-tooltip', 'start');
      b.setAttribute('data-rate', r[0]); b.setAttribute('aria-label', r[1]);
      b.setAttribute('aria-pressed', String(m.rating === r[0]));
      b.appendChild(thumb(r[0]));
      b.addEventListener('click', function () { rate(m, r[0], row, b); });
      g.appendChild(b);
    });
    if (m.rated) row.appendChild(el('span', null, 'Thanks for the feedback'));
    return row;
  }

  var REASONS = {
    up:   { title: 'Glad it helped! What was good?', reasons: ['Accurate', 'Clear', 'Quick', 'Something else'] },
    down: { title: 'Sorry about that. What went wrong?', reasons: ['Wrong or made up', 'Didn’t answer my question', 'Too long', 'Something else'] },
  };
  var rated = null;   // the answer being rated while the modal is open
  function rate(m, value, group, opener) {
    m.rating = value;
    group.querySelectorAll('[data-rate]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-rate') === value));
    });
    persist();
    sendRating({ id: m.id, rating: value });
    rated = { m: m, value: value, group: group };
    var r = REASONS[value];
    feedback.querySelector('[data-feedback-title]').textContent = r.title;
    var list = feedback.querySelector('[data-feedback-reasons]');
    list.textContent = '';
    r.reasons.forEach(function (label) {
      var b = el('button', 'chip', label); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); });
      var li = el('li'); li.appendChild(b); list.appendChild(li);
    });
    feedback.querySelector('textarea').value = '';
    modal.open(opener);
  }

  /* A modal of this panel only (styles/components/modal.css): the rest of
     the panel goes inert while it is open, the page does not. */
  var modal = (function (wrap) {
    var opener = null;
    function others() { return Array.prototype.filter.call(panel.children, function (n) { return n !== wrap; }); }
    return {
      isOpen: function () { return !wrap.hidden; },
      open: function (from) {
        opener = from;
        others().forEach(function (n) { n.inert = true; });
        wrap.hidden = false;
        // the first thing to act on, not the close button in the header
        var first = wrap.querySelector('.chip, textarea');
        if (first) first.focus();
      },
      close: function () {
        wrap.hidden = true;
        others().forEach(function (n) { n.inert = false; });
        if (opener) opener.focus();
      },
    };
  })(feedback);

  // Skip, and the header's close button (one of the two is shown)
  feedback.querySelectorAll('[data-feedback-cancel]').forEach(function (b) { b.addEventListener('click', function () { modal.close(); }); });
  feedback.addEventListener('click', function (e) { if (e.target === feedback) modal.close(); });   // backdrop
  feedback.querySelector('form').addEventListener('submit', function (e) {
    e.preventDefault();
    // The reasons and the note join the rating already sent, on the
    // Worker, next to the question and the answer (worker/visits.js).
    sendRating({
      id: rated.m.id, rating: rated.value,
      reasons: Array.prototype.map.call(feedback.querySelectorAll('[data-feedback-reasons] [aria-pressed="true"]'), function (b) { return b.textContent; }),
      note: feedback.querySelector('textarea').value.trim(),
    });
    rated.m.rated = true; persist();
    if (!rated.group.querySelector('span')) rated.group.appendChild(el('span', null, 'Thanks for the feedback'));
    modal.close();
  });

  // Only answers the Worker kept have an id (not the written fallbacks),
  // and nothing is sent for a visitor who asked not to be tracked.
  function sendRating(r) {
    if (!r.id || !tracking() || !navigator.sendBeacon) return;
    try { navigator.sendBeacon('/api/feedback', new Blob([JSON.stringify(r)], { type: 'application/json' })); } catch (x) {}
  }
  function tracking() { return !!(window.Visits && window.Visits.on); }
  function newId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return null;
  }
  // The open chat's id, so its questions read together on /stats/. It
  // lives as long as the chat does.
  function chatId() { return chat.id; }

  // The open chat goes to the top of the list once it has a question; a
  // specimen (the assistant patterns page) is shown, never stored.
  function persist() {
    chat.messages = transcript;
    chat.updated = Date.now();
    if (!chat.specimen && transcript.length && chats.indexOf(chat) < 0) chats.unshift(chat);   // a new chat goes first; the rest keep their places
    chats = chats.slice(0, MAX_CHATS);
    save();
    renderTitle();
  }
  function save() {
    store(session, 'agent-chats', JSON.stringify(chats));
    var kept = chats.filter(function (c) { return c.kept; });
    store(local, 'agent-kept', kept.length ? JSON.stringify(kept) : null);
    store(session, 'agent-current', chat.specimen ? null : chat.id);
  }

  var turn = null;   // the answer streaming right now: { stop, li, scrolled }
  function ask(q) {
    q = q.trim();
    var pasted = shot;
    if ((!q && !pasted) || turn || q.length > LIMIT) return;
    var asked = { from: 'user', text: q ? [q] : [] };
    if (pasted) asked.image = pasted.thumb;
    var question = say(asked);
    pin(question);
    input.value = ''; send.disabled = true; attach(null); counted();
    if (pasted && window.GuideAI) { readShot(asked, pasted, q, question); return; }
    if (!window.GuideAI) {     // the AI's script did not load: answer from what is written here
      setTimeout(function () {
        var a = answer(q); a.rateable = true; say(a);
        requestAnimationFrame(function () { settle(question); });
      }, 350);
      return;
    }
    // "assistant patterns: short" / "assistant patterns: full": a specimen, in this chat
    var test = q.toLowerCase().match(/^assistant patterns:\s*(\w+)$/);
    if (test && specimens[test[1]]) { streamAnswer(q, specimens[test[1]]); return; }
    streamAnswer(q);
  }

  function history() {
    return transcript.filter(function (m) { return !m.offline; }).slice(-12).map(function (m) {
      var content = m.md !== undefined ? m.md : (m.text || []).join('\n\n');
      // a screenshot goes as its text, read once (readShot)
      if (m.shotText) content = (content ? content + '\n\n' : '') + 'Text of the screenshot I pasted:\n' + m.shotText;
      return { role: m.from === 'user' ? 'user' : 'assistant', content: content };
    }).filter(function (m) { return m.content.trim(); });
  }

  // ---- screenshots: pasted into the box (⌘V / Ctrl + V) ----
  // Shrunk in the browser (at most 1600px, JPEG), shown as a thumbnail
  // above the text until sent or removed. On sending, the Worker has a
  // vision model read its text (/api/image) once; that text goes with
  // the question, to the AI and in the chat's history. The picture
  // itself is never stored: only a small thumbnail, in the chat, here.
  var shot = null;
  var attachment = form.querySelector('.assistant-attachment');
  var attachmentImg = attachment.querySelector('img');
  function attach(s) {
    shot = s;
    attachment.hidden = !s;
    attachmentImg.src = s ? s.thumb : '';
    if (!turn) send.disabled = !canSend();
  }
  attachment.querySelector('button').addEventListener('click', function () { attach(null); input.focus(); });
  function shrink(file, max, quality) {
    return createImageBitmap(file).then(function (bmp) {
      var k = Math.min(1, max / Math.max(bmp.width, bmp.height));
      var c = document.createElement('canvas');
      c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      var g = c.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);   // a transparent screenshot reads as on white
      g.drawImage(bmp, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', quality);
    });
  }
  input.addEventListener('paste', function (e) {
    var items = e.clipboardData ? Array.prototype.slice.call(e.clipboardData.items) : [];
    var img = items.filter(function (i) { return i.kind === 'file' && /^image\//.test(i.type); })[0];
    if (!img || e.clipboardData.getData('text/plain')) return;   // text (with a picture of it, from some apps) pastes as text
    e.preventDefault();
    take(img.getAsFile());
  });
  function take(file) {
    if (!file || !/^image\//.test(file.type)) return;
    Promise.all([shrink(file, 1600, 0.85), shrink(file, 400, 0.7)])
      .then(function (r) { attach({ data: r[0], thumb: r[1] }); input.focus(); })
      .catch(function () {});
  }
  // The same, from the button (the file picker; photos on a phone) ...
  var picker = form.querySelector('[data-attach-file]');
  form.querySelector('[data-attach]').addEventListener('click', function () { picker.click(); });
  picker.addEventListener('change', function () { take(picker.files[0]); picker.value = ''; });
  // ... and dropped anywhere on the panel; the input lights while one is over it.
  var drags = 0;
  function carriesImage(e) {
    return e.dataTransfer && Array.prototype.some.call(e.dataTransfer.items || [], function (i) { return i.kind === 'file' && /^image\//.test(i.type); });
  }
  panel.addEventListener('dragenter', function (e) {
    if (!carriesImage(e)) return;
    drags++; form.setAttribute('data-dropping', '');
  });
  panel.addEventListener('dragover', function (e) {
    if (!carriesImage(e)) return;
    e.preventDefault(); e.dataTransfer.dropEffect = 'copy';
  });
  panel.addEventListener('dragleave', function (e) {
    if (!carriesImage(e)) return;
    if (--drags <= 0) { drags = 0; form.removeAttribute('data-dropping'); }
  });
  panel.addEventListener('drop', function (e) {
    drags = 0; form.removeAttribute('data-dropping');
    if (!carriesImage(e)) return;
    e.preventDefault();
    take(e.dataTransfer.files[0]);
  });

  // ---- how long the question is ----
  // The Worker takes 12,000 characters of a question (worker/index.js,
  // MAX_QUESTION), room for a long job description pasted as text. Near
  // that, the count shows; over it, Send waits and the count says by how
  // much, rather than the end being cut off unseen.
  var LIMIT = 12000, SHOW_FROM = 10000;
  var count = form.querySelector('.assistant-count');
  var over = false;
  function counted() {
    var n = input.value.length;
    over = n > LIMIT;
    count.hidden = n < SHOW_FROM;
    count.toggleAttribute('data-over', over);
    count.textContent = '';
    if (over) count.appendChild(setIcon('danger', true));
    count.appendChild(document.createTextNode(n.toLocaleString('en') + ' / ' + LIMIT.toLocaleString('en')));
    if (over) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    if (count.hidden) input.removeAttribute('aria-describedby'); else input.setAttribute('aria-describedby', 'assistant-count');
    return over;
  }
  function canSend() { return !counted() && (!!input.value.trim() || !!shot); }
  function readShot(asked, pasted, q, question) {
    var li = el('li', 'assistant-pending');
    li.setAttribute('data-from', 'assistant');
    var step = el('p', 'assistant-step', 'Reading the screenshot');
    step.setAttribute('data-working', '');
    li.appendChild(step);
    log.insertBefore(li, spacer);
    var controller = new AbortController();
    turn = { li: li, stop: function () { controller.abort(); } };
    busy(true);
    fetch('/api/image', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ image: pasted.data }), signal: controller.signal,
    }).then(function (res) { return res.ok ? res.json() : Promise.reject(res.status); })
      .then(function (j) {
        li.remove(); turn = null; busy(false);
        asked.shotText = String(j.text || '').trim();
        persist();
        if (!asked.shotText) throw 'empty';
        streamAnswer(q || 'Here is a screenshot.');
      })
      .catch(function (err) {
        li.remove(); turn = null; busy(false);
        if (err && err.name === 'AbortError') return;
        say({ from: 'assistant', offline: true, text: ['I couldn’t read the screenshot just now. You can paste its text instead.'] });
        requestAnimationFrame(function () { settle(question); });
      });
  }
  // What the visitor is looking at, for the AI: this page, and the section
  // heading (an h2 in <main>) at the top of the reading area right now.
  // The Worker looks the section's text up in its own index of the site
  // (scripts/guide-index.mjs); only the path and the heading are sent.
  function lookingAt() {
    var scroller = document.querySelector('.page');
    var panel = scroller && getComputedStyle(scroller).overflowY === 'auto';
    var line = (panel ? scroller.getBoundingClientRect().top : 0) + (header ? header.offsetHeight : 0) + 40;
    var heading = 'intro';
    document.querySelectorAll('main h2').forEach(function (h) {
      if (h.getBoundingClientRect().top <= line) heading = h.textContent.trim().replace(/\s+/g, ' ');
    });
    return { path: here, heading: heading };
  }

  // ---- what it reads with the question: a chip at the top of the input ----
  // The page, and the section in view ("About · Experience"), kept current
  // as the visitor scrolls: exactly what lookingAt() sends. Left out (×),
  // it stays as a dashed chip that puts it back; until then questions go
  // without it. A new chat or another page starts with it included. Pages the assistant has no index
  // of (noindex: the styleguide, 404) show none and send none.
  var context = form.querySelector('.assistant-context');
  var contextChip = context.querySelector('.assistant-context-chip');
  var contextAdd = context.querySelector('[data-context-add]');
  var contextNames = context.querySelectorAll('[data-context-name]');
  // the page's name as the step line says it (worker/index.js, pageName)
  var pageLabel = { '/': 'Home', '/about/': 'About', '/contact/': 'Contact' }[here] ||
                  (document.querySelector('[data-menu-current]') || {}).textContent || '';
  var indexed = !document.querySelector('meta[name="robots"][content*="noindex"]');
  var leftOut = false;
  function showContext() {
    var on = indexed && !!pageLabel.trim();
    context.hidden = !on;
    if (!on) return;
    var refocus = context.contains(document.activeElement);
    contextChip.hidden = leftOut; contextAdd.hidden = !leftOut;
    if (refocus) (leftOut ? contextAdd : contextChip.querySelector('.button')).focus();   // keep the keyboard where it was
    var h = lookingAt().heading;
    var name = pageLabel.trim() + (h && h !== 'intro' && h !== pageLabel.trim() ? ' · ' + h : '');
    contextNames.forEach(function (n) { if (n.textContent !== name) n.textContent = name; });
  }
  function pageContext() { return indexed && !leftOut ? lookingAt() : null; }
  contextChip.querySelector('.button').addEventListener('click', function () { leftOut = true; showContext(); });
  contextAdd.addEventListener('click', function () { leftOut = false; showContext(); });
  var contextFrame = 0;
  function contextSoon() { if (!contextFrame) contextFrame = requestAnimationFrame(function () { contextFrame = 0; showContext(); }); }
  window.addEventListener('scroll', contextSoon, { passive: true });
  var pageScroller = document.querySelector('.page');
  if (pageScroller) pageScroller.addEventListener('scroll', contextSoon, { passive: true });
  window.addEventListener('resize', contextSoon);
  contextSoon();   // after the header is known (open / close, below)

  // THINKING. The reply slot appears at once with a step line, in the
  // present tense and shimmering while the assistant works: "Thinking", then
  // "Reading Home and About" once the Worker says what it read. The first
  // revealed word settles it into the past tense ("Read Home and About"),
  // and the answer grows under it, in place -- no second bubble, no
  // reflow. With nothing read, the line goes when the answer starts.
  function streamAnswer(q, written) {
    var li = el('li', 'assistant-pending');
    li.setAttribute('data-from', 'assistant');
    var step = el('p', 'assistant-step', 'Thinking');
    step.setAttribute('data-working', '');
    li.appendChild(step);
    log.insertBefore(li, spacer);
    var body = null, readList = [];
    turn = { li: li };
    busy(true);
    var question = lastQuestion();
    var id = written ? null : newId();
    function finish() { requestAnimationFrame(function () { settle(question); }); }
    turn.stop = window.GuideAI.stream({
      url: '/api/ask',
      text: written ? written.answer : undefined,
      read: written ? written.read : undefined,
      body: { messages: history(), page: pageContext(), id: id, chat: tracking() ? chatId() : null, track: tracking() },
      onRead: function (list) {
        readList = list;
        if (!body && list.length) step.textContent = 'Reading ' + readNames(list);
      },
      onReveal: function (shown, ages) {
        if (!body) {
          li.className = '';
          step.removeAttribute('data-working');
          if (readList.length) step.textContent = 'Read ' + readNames(readList); else step.remove();
          body = el('div', 'assistant-md'); li.appendChild(body);
        }
        window.GuideAI.renderMarkdown(body, shown);
        window.GuideAI.fadeNewest(body, ages);
        updateJumpSoon();                    // the view itself never moves
      },
      onDone: function (finalText) {
        li.remove();
        turn = null; busy(false);
        // A go link in the answer: the assistant takes the visitor there, once,
        // now (never again when the chat is drawn later).
        var go = /\[([^\]]+)\]\(go:(\/(?!\/)[^)\s]*)\)/.exec(finalText);
        var went = go ? { name: go[1], href: go[2] } : null;
        if (finalText.trim()) say({ from: 'assistant', md: finalText, read: readList, rateable: true, id: id, went: went });
        finish();
        if (went) goTo(went.href);
      },
      onError: function (kind) {
        li.remove();
        turn = null; busy(false);
        say(offline(kind, q));
        finish();
      },
    }).stop;
  }

  // Errors are sentences, followed by what the guide knows offline.
  function offline(kind, q) {
    var reset = new Date(); reset.setUTCHours(24, 0, 0, 0);
    var why = {
      quota: 'I’ve used up today’s free AI answers; they come back at ' + reset.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' your time.',
      rate: 'That’s a lot of questions at once; give me a minute.',
    }[kind] || 'I couldn’t reach the AI just now.';
    var a = answer(q);
    return { offline: true, rateable: true, read: a.read, md: '*' + why + ' Here’s what I know offline.*\n\n' + a.md, see: a.see, cards: a.cards, suggestions: a.suggestions };
  }

  // Send becomes Stop while an answer streams, in the same place.
  function busy(on) {
    form.toggleAttribute('data-busy', on);
    send.setAttribute('aria-label', on ? 'Stop' : 'Send');
    send.disabled = on ? false : !canSend();
  }

  transcript.forEach(render);

  // The blank state: shown while the conversation is empty, with this
  // room's suggestions; it gives way as soon as anything is said.
  var empty = panel.querySelector('.assistant-empty');
  var blank = blankState();
  empty.querySelector('[data-empty-title]').textContent = blank.title;
  var options = empty.querySelector('[data-empty-options]');
  blank.options.forEach(function (o) {
    var b = el('button'); b.type = 'button';
    var i = el('span'); i.appendChild(icon(o.icon)); b.appendChild(i);
    b.appendChild(el('strong', null, o.title));
    b.addEventListener('click', function () { ask(o.q); });
    var li = el('li'); li.appendChild(b); options.appendChild(li);
  });
  // (Also called while the saved conversation is first drawn, before
  // `empty` is looked up just above -- hence the guard.)
  // Before the first question the input sits under the topics, so it
  // offers the rest: "Something else…". After that, its own placeholder.
  function updateEmpty() {
    var has = log.children.length > 1;    // the spacer is always there
    if (empty) empty.hidden = has;
    if (clearBtn) clearBtn.disabled = !has;
    input.placeholder = has ? PLACEHOLDER : 'Something else…';
  }
  updateEmpty();

  // Carried across pages for the session: where the conversation was
  // scrolled to, and anything half-typed.
  var VIEW = 'guide-view';
  var view = {}; try { view = JSON.parse(read(session, VIEW)) || {}; } catch (e) {}
  setSpacer(restSpace());
  if (typeof view.top === 'number' && !view.bottom) log.scrollTop = view.top;
  else log.scrollTop = log.scrollHeight;    // otherwise open on the latest
  if (view.draft) { input.value = view.draft; send.disabled = !canSend(); }
  window.addEventListener('pagehide', function () {
    if (REACT) return;   // the app keeps its own
    store(session, VIEW, JSON.stringify({
      top: log.scrollTop,
      bottom: log.scrollTop + log.clientHeight >= log.scrollHeight - 2,
      draft: input.value,
    }));
  });


  // ---- composer ----
  input.addEventListener('input', function () { if (turn) counted(); else send.disabled = !canSend(); });
  input.addEventListener('keydown', function (e) {
    // Cmd/Ctrl + B and I: bold and italic. A text box shows no styling,
    // so the selection is wrapped in the marks (**bold**, *italic*) and
    // the sent message shows it styled. Pressed again, the marks come off.
    var key = e.key.toLowerCase();
    if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && (key === 'b' || key === 'i')) {
      e.preventDefault();
      var mark = key === 'b' ? '**' : '*', n = mark.length;
      var a = input.selectionStart, b = input.selectionEnd, v = input.value, picked = v.slice(a, b);
      var wrapped = v.slice(a - n, a) === mark && v.slice(b, b + n) === mark &&
                    (n === 2 || (v.charAt(a - 2) !== '*' || v.slice(a - 3, a) === '***'));   // "*" inside "**" is bold, not italic
      var text, from, to;
      if (wrapped) { input.setSelectionRange(a - n, b + n); text = picked; from = a - n; to = b - n; }
      else { text = mark + picked + mark; from = a + n; to = b + n; }
      // (insertText keeps the box's own undo; setRangeText is the fallback)
      if (!document.execCommand || !document.execCommand('insertText', false, text)) {
        input.setRangeText(text); input.dispatchEvent(new Event('input', { bubbles: true }));
      }
      input.setSelectionRange(from, to);
      return;
    }
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(input.value); }
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (turn) turn.stop(); else ask(input.value);
  });

  // ---- open / close ----
  // The page panel narrowing can rewrap the text, so the reader's place is
  // kept by ELEMENT, not by scroll number: note the element at the top of
  // the reading area, and keep it exactly where it was.
  var page = document.querySelector('.page');
  var header = document.querySelector('.site-header');
  var wide = window.matchMedia('(min-width: 761px)');
  var touch = window.matchMedia('(pointer: coarse)');
  function panelScrolls() { return page && getComputedStyle(page).overflowY === 'auto'; }
  function scrollTop() { return panelScrolls() ? page.scrollTop : window.pageYOffset; }
  function scrollTo(y) { if (panelScrolls()) page.scrollTop = y; else window.scrollTo(0, y); }

  var READABLE = 'main h1, main h2, main h3, main h4, main p, main li, main dt, main dd, main figure, main blockquote, main .work-tile';
  function readingAnchor() {
    var line = (panelScrolls() ? page.getBoundingClientRect().top : 0) + (header ? header.offsetHeight : 0);
    var nodes = document.querySelectorAll(READABLE);
    for (var i = 0; i < nodes.length; i++) {
      var r = nodes[i].getBoundingClientRect();
      if (r.height && r.bottom > line) return { el: nodes[i], top: r.top };
    }
    return null;
  }
  function keepPlace(anchor) {
    if (anchor) scrollTo(scrollTop() + anchor.el.getBoundingClientRect().top - anchor.top);
  }

  function isOpen() { return d.getAttribute('assistant') === 'open'; }
  // The header's button says what it will do: "Ask AI" while the panel is
  // closed, "Close AI" while it is open (its name is its tooltip).
  function nameToggle(t, open) {
    t.setAttribute('aria-expanded', String(open));
    t.setAttribute('aria-label', open ? 'Close AI' : 'Ask AI');
    shortcut(t, open ? KEYS.close : KEYS.ask);
  }

  // ---- shortcuts (components/shortcut.css) ----
  // ⌘K / Ctrl + K asks: it opens the panel and puts the cursor in the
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
  var measure = null;
  function shortcut(control, keys) {
    if (!keysShown) return;
    control.setAttribute('aria-keyshortcuts', keys.aria);
    if (control.getAttribute('data-shortcut') === keys.show) return;
    control.setAttribute('data-shortcut', keys.show);
    // the keys' width, for the room the tooltip leaves (--key-room)
    if (!measure) {
      measure = el('kbd', 'shortcut'); measure.setAttribute('aria-hidden', 'true');
      measure.style.position = 'absolute'; measure.style.visibility = 'hidden';   // CSSOM: CSP-safe
      document.body.appendChild(measure);
    }
    measure.textContent = keys.show;
    control.style.setProperty('--key-room', measure.getBoundingClientRect().width + 'px');
  }
  document.addEventListener('keydown', function (e) {
    if (e.key.toLowerCase() !== 'k' || e.shiftKey || e.altKey || !(mac ? e.metaKey && !e.ctrlKey : e.ctrlKey && !e.metaKey)) return;
    e.preventDefault();
    if (!isOpen()) setOpen(true);
    focusInput();
  });
  // Opening and closing is just the attribute: CSS moves the real panels
  // (styles/shell.css). While the page panel's edge moves, its text may
  // rewrap; keepPlace runs on every frame of the movement, so the
  // paragraph being read stays where it is the whole way, not only at the end.
  function setOpen(open, from) {
    if (open === isOpen()) return;
    var anchor = readingAnchor();
    open ? d.setAttribute('assistant', 'open') : d.removeAttribute('assistant');
    holdPlace(anchor);
    store(local, 'assistant', open ? 'open' : 'closed');   // 'closed' outlasts the default (appearance-init.js)
    toggles.forEach(function (t) { nameToggle(t, open); });
    fitViewport();
    if (open) {
      updateJumpSoon();
      // On touch screens focusing the box would pop up the keyboard
      // and shove everything again; there it waits for a tap.
      if (!touch.matches) focusInput();
    } else if (panel.contains(document.activeElement)) {
      var back = from || toggles.filter(function (t) { return t.offsetParent; })[0];
      if (back) back.focus({ preventScroll: true });
    }
  }
  /* Phones: the panel fills the screen, but with the keyboard up iOS
     shows only part of it (the visual viewport) and slides the page under
     it. While open there, the panel is sized and placed to exactly that
     visible part, so the input sits right above the keyboard and nothing
     shows below it. Inline sizes are CSSOM, which the CSP allows. */
  var phone = window.matchMedia('(max-width: 760px)');
  var vv = window.visualViewport;
  function fitViewport() {
    if (!vv || !phone.matches || !isOpen()) {
      panel.style.top = panel.style.height = panel.style.bottom = '';
      return;
    }
    panel.style.top = vv.offsetTop + 'px';
    panel.style.bottom = 'auto';
    panel.style.height = vv.height + 'px';
  }
  if (vv) {
    vv.addEventListener('resize', fitViewport);
    vv.addEventListener('scroll', fitViewport);
  }
  if (phone.addEventListener) phone.addEventListener('change', fitViewport);
  fitViewport();   // a panel kept open from the last visit

  var holding = 0;
  // The panel's duration in ms. The built stylesheet may write 300ms as
  // .3s, so the unit is read, not assumed.
  function panelMs() {
    var v = getComputedStyle(d).getPropertyValue('--duration-panel').trim();
    return (parseFloat(v) || 0) * (/ms$/.test(v) ? 1 : /s$/.test(v) ? 1000 : 1);
  }
  function holdPlace(anchor) {
    cancelAnimationFrame(holding);
    if (!anchor) return;
    var until = performance.now() + panelMs() + 50;
    (function frame(now) {
      keepPlace(anchor);
      if (now < until) holding = requestAnimationFrame(frame);
    })(performance.now());
  }
  toggles.forEach(function (t) {
    nameToggle(t, isOpen());
    t.addEventListener('click', function () { setOpen(!isOpen(), t); });
  });
  closeBtn.addEventListener('click', function () { setOpen(false); });
  shortcut(closeBtn, KEYS.close);
  // measured again once the font has arrived (before, it is the fallback's width)
  if (document.fonts) document.fonts.ready.then(function () {
    Array.prototype.forEach.call(document.querySelectorAll('[data-shortcut]'), function (c) {
      var show = c.getAttribute('data-shortcut'); c.removeAttribute('data-shortcut');
      shortcut(c, show === KEYS.close.show ? KEYS.close : KEYS.ask);
    });
  });

  // ---- More options ----
  var menu = document.getElementById('guide-menu');
  // Keep this chat for the next visit: the visitor's choice, never asked
  // for -- the guide doesn't prompt; it's here when wanted.
  var keepButton = menu.querySelector('[data-guide-keep]');
  keepButton.addEventListener('click', function () {
    chat.kept = !chat.kept;
    save();
    renderMenu();
  });
  function renderMenu() { keepButton.setAttribute('aria-pressed', String(!!chat.kept)); }
  // A popover lives in the top layer, so it's placed by hand under its button.
  menu.addEventListener('beforetoggle', function (e) {
    if (e.newState !== 'open') return;
    var r = panel.querySelector('[popovertarget="guide-menu"]').getBoundingClientRect();
    menu.style.top = Math.round(r.bottom + 6) + 'px';            // CSSOM: CSP-safe
    menu.style.right = Math.round(window.innerWidth - r.right) + 'px';
  });
  renderMenu();

  // Clear: this chat is deleted (from both lists) and a new, empty one
  // opens, with the blank state.
  clearBtn.addEventListener('click', function () {
    if (turn) turn.stop();
    var gone = chat;
    chats = chats.filter(function (c) { return c !== gone; });
    openChat(blankChat());
    if (menu.matches(':popover-open')) menu.hidePopover();
    input.focus({ preventScroll: true });
  });

  // Opening a chat: an answer in flight is stopped first (and kept in the
  // chat it belongs to), then the log is redrawn, on its latest message.
  function openChat(c) {
    if (context) { leftOut = false; showContext(); }   // a chat's own choice: each starts with the page
    if (turn) turn.stop();
    chat = c; transcript = c.messages;
    Array.prototype.slice.call(log.children).forEach(function (n) { if (n !== spacer) n.remove(); });
    transcript.forEach(render);
    store(session, VIEW, null);
    userScrolled = false;
    setSpacer(restSpace());
    log.scrollTop = transcript.length ? log.scrollHeight : 0;
    updateEmpty(); updateJump(); renderMenu(); renderTitle();
    save();
  }

  // ---- the title: the open chat's, and the list of chats ----
  var titleButton = panel.querySelector('.assistant-title');
  var titleText = titleButton.querySelector('[data-chat-title]');
  var chatsMenu = document.getElementById('assistant-chats');
  var chatList = chatsMenu.querySelector('[data-chat-list]');
  var newChat = chatsMenu.querySelector('[data-chat-new]');
  // No chats yet: no title at all (the panel is the blank state). Once
  // there are chats, the open one's title, "New chat" while it is empty,
  // always with the list of the others.
  var titleHeading = titleButton.parentElement;
  function renderTitle() {
    titleText.textContent = titleOf(chat);
    titleHeading.hidden = !chats.length;
  }
  chatsMenu.addEventListener('beforetoggle', function (e) {
    if (e.newState !== 'open') return;
    chatList.textContent = '';
    chats.forEach(function (c) {
      var b = el('button'); b.type = 'button';
      b.appendChild(el('span', null, titleOf(c)));
      if (c === chat) b.setAttribute('aria-current', 'true');
      if (chats.length > 1) b.setAttribute('aria-describedby', 'assistant-chats-how');
      b.addEventListener('click', function (e) {
        if (dragged) { e.preventDefault(); return; }   // the end of a drag, not a choice
        chatsMenu.hidePopover(); if (c !== chat) openChat(c);
      });
      var li = el('li'); li.chat = c; li.appendChild(b); chatList.appendChild(li);
    });
    chatStatus.textContent = '';
    newChat.hidden = !transcript.length;     // this one is new already
    var r = titleButton.getBoundingClientRect();
    chatsMenu.style.top = Math.round(r.bottom + 6) + 'px';           // CSSOM: CSP-safe
    chatsMenu.style.left = Math.round(r.left) + 'px';
  });
  // ---- arranging the chats ----
  // Dragged with a mouse, or on touch after a moment's hold (a quick swipe
  // still scrolls the list); with the keyboard, Alt and the arrow keys move
  // the focused chat, and the arrow keys alone go from chat to chat. New
  // chat is not in the list: it stays last, under its line. The order is
  // the visitor's from then on (persist() no longer sorts).
  var chatStatus = chatsMenu.querySelector('.assistant-chats-status');
  var dragged = false;
  function ms(name) {
    var v = getComputedStyle(d).getPropertyValue(name).trim();
    return (parseFloat(v) || 0) * (/ms$/.test(v) ? 1 : 1000);
  }
  // Move an item in the list and the chats, the others gliding to their
  // new places (FLIP: measured before and after, animated back to zero).
  function moveItem(li, to) {
    var items = Array.prototype.slice.call(chatList.children);
    var from = items.indexOf(li);
    if (to < 0 || to >= items.length || to === from) return false;
    var before = items.map(function (n) { return n.getBoundingClientRect().top; });
    chatList.insertBefore(li, items[to + (to > from ? 1 : 0)] || null);
    chats.splice(to, 0, chats.splice(from, 1)[0]);
    var time = ms('--duration-fast');
    items.forEach(function (n, i) {
      if (n === li || !time) return;
      var dy = before[i] - n.getBoundingClientRect().top;
      if (dy) n.animate([{ transform: 'translateY(' + dy + 'px)' }, { transform: 'none' }], { duration: time, easing: 'ease' });
    });
    return true;
  }
  function itemOf(t) { var li = t.closest && t.closest('li'); return li && li.parentNode === chatList ? li : null; }

  chatList.addEventListener('keydown', function (e) {
    var li = itemOf(e.target);
    if (!li || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
    e.preventDefault();
    var items = Array.prototype.slice.call(chatList.children), at = items.indexOf(li);
    var to = at + (e.key === 'ArrowUp' ? -1 : 1);
    if (e.altKey) {
      if (moveItem(li, to)) {
        li.firstChild.focus();
        save();
        chatStatus.textContent = titleOf(li.chat) + ': ' + (to + 1) + ' of ' + items.length;
      }
    } else if (items[to]) items[to].firstChild.focus();
    else if (to >= items.length && !newChat.hidden) newChat.focus();
  });
  newChat.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowUp' || !chatList.lastChild) return;
    e.preventDefault(); chatList.lastChild.firstChild.focus();
  });

  var drag = null;
  chatList.addEventListener('pointerdown', function (e) {
    var li = itemOf(e.target);
    if (!li || e.button !== 0 || chats.length < 2) return;
    dragged = false;
    drag = { li: li, id: e.pointerId, y: e.clientY, touch: e.pointerType !== 'mouse', live: false, hold: 0 };
    // touch: a hold starts it (a quick move is a scroll); mouse: moving does
    if (drag.touch) drag.hold = setTimeout(function () { if (drag) start(); }, 350);
  });
  function start() {
    drag.live = true; dragged = true;
    drag.li.setAttribute('data-dragging', '');
    chatList.setAttribute('data-arranging', '');
    try { drag.li.setPointerCapture(drag.id); } catch (err) {}
  }
  chatList.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dy = e.clientY - drag.y;
    if (!drag.live) {
      if (Math.abs(dy) < 4) return;
      if (drag.touch) { clearTimeout(drag.hold); drag = null; return; }   // it was a scroll
      start();
    }
    // Its middle past a neighbour's middle: they swap, and the pointer's
    // start moves by as much, so it stays under the pointer. Layout
    // positions (offsetTop) ignore the transforms of the gliding ones.
    var li = drag.li, moved = true;
    while (moved) {
      moved = false;
      var mid = li.offsetTop + dy + li.offsetHeight / 2;
      var below = li.nextElementSibling, above = li.previousElementSibling;
      var at = Array.prototype.indexOf.call(chatList.children, li), was = li.offsetTop;
      if (below && mid > below.offsetTop + below.offsetHeight / 2) moved = moveItem(li, at + 1);
      else if (above && mid < above.offsetTop + above.offsetHeight / 2) moved = moveItem(li, at - 1);
      if (moved) { drag.y += li.offsetTop - was; dy = e.clientY - drag.y; }
    }
    drag.li.style.translate = '0 ' + dy + 'px';    // CSSOM: CSP-safe
  });
  // touch: once a drag has started, the list must not scroll under it
  chatList.addEventListener('touchmove', function (e) { if (drag && drag.live) e.preventDefault(); }, { passive: false });
  function drop(e) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    clearTimeout(drag.hold);
    var li = drag.li, live = drag.live;
    drag = null;
    if (!live) return;
    var dy = parseFloat(li.style.translate.split(' ')[1]) || 0;
    li.style.translate = '';
    li.removeAttribute('data-dragging');
    chatList.removeAttribute('data-arranging');
    var time = ms('--duration-fast');
    if (dy && time) li.animate([{ transform: 'translateY(' + dy + 'px)' }, { transform: 'none' }], { duration: time, easing: 'ease' });
    save();
    setTimeout(function () { dragged = false; }, 0);   // after the click this release makes
  }
  chatList.addEventListener('pointerup', drop);
  chatList.addEventListener('pointercancel', drop);

  newChat.addEventListener('click', function () {
    chatsMenu.hidePopover();
    openChat(blankChat());
    input.focus({ preventScroll: true });
  });
  renderTitle();

  // ---- taking the visitor somewhere: go links (the assistant's one action) ----
  // A place is a page, or a page's section by its heading: /#skills is
  // the heading "Skills" on Home (slug(), the same in worker/index.js).
  // Headings have no ids of their own, so the section is found by its
  // heading's words; a closed "See more" around it is opened. On another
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
    cancelAnimationFrame(holding);   // the move replaces keeping the place (holdPlace)
    for (var p = target.parentElement; p; p = p.parentElement) if (p.tagName === 'DETAILS') p.open = true;
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
  }
  function goTo(href) {
    var u = new URL(href, location.href);
    if (u.origin !== location.origin) return;
    // On a phone the panel covers the page: close it, or the move happens
    // out of sight (and the next page would open with it covering again).
    if (window.matchMedia('(max-width: 760px)').matches) setOpen(false);
    var samePage = u.pathname.replace(/\/?$/, '/') === location.pathname.replace(/\/?$/, '/');
    if (!samePage) { setTimeout(function () { location.assign(u.pathname + u.hash); }, 900); return; }   // a moment to read where
    var target = u.hash ? section(u.hash) : document.querySelector('main h1');
    if (target) reveal(target);
  }
  log.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    var u = new URL(a.href);
    if (u.origin !== location.origin) return;            // LinkedIn, email: as they are
    var samePage = u.pathname.replace(/\/?$/, '/') === location.pathname.replace(/\/?$/, '/');
    if (a.hasAttribute('data-go') && samePage) { e.preventDefault(); goTo(a.getAttribute('href')); return; }
    // Any other link of this site from the chat, on a phone, where the
    // panel covers the page: the panel slides away first, then the page
    // goes. It stays closed there; opened again, the chat is as it was
    // (it is kept for the visit).
    if (!phone.matches || !isOpen()) return;
    e.preventDefault();
    setOpen(false);
    var wait = panelMs();
    setTimeout(function () { location.assign(u.pathname + u.search + u.hash); }, wait);
  });
  // Arriving with a section's address the browser could not find (no id):
  // find it by its heading.
  if (location.hash && !document.getElementById(decodeURIComponent(location.hash.slice(1)))) {
    var arrived = section(location.hash);
    if (arrived) requestAnimationFrame(function () { reveal(arrived); });
  }

  // ---- specimens: written answers, streamed as the AI's, for testing ----
  // The buttons on /assistant-patterns/ play one in a chat of its own, never
  // stored (ask() plays them too when their phrase is typed). Nothing
  // goes to the Worker.
  var specimens = data.specimens || {};
  document.querySelectorAll('[data-assistant-specimen]').forEach(function (b) {
    b.addEventListener('click', function () {
      var s = specimens[b.getAttribute('data-assistant-specimen')];
      if (REACT) { if (shell.specimen) shell.specimen(s, b); return; }
      if (!s || !window.GuideAI || turn) return;
      setOpen(true, b);
      openChat(blankChat(true));
      var question = say({ from: 'user', text: [s.question] });
      pin(question);
      streamAnswer(s.question, s);
    });
  });

  // The browser restores the window's scroll on reload and Back, but not a
  // panel's. Do it ourselves -- only then; a fresh visit starts at the top.
  var KEY = 'guide-scroll:' + location.pathname;
  window.addEventListener('pagehide', function () { store(session, KEY, String(scrollTop())); });
  var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  if (nav && (nav.type === 'reload' || nav.type === 'back_forward') && panelScrolls()) {
    var saved = +read(session, KEY);
    if (saved) scrollTo(saved);
  }
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (shell.escape && shell.escape()) return;   // the app's own innermost layer
    if (modal.isOpen()) modal.close();        // the innermost layer closes first
    else if (isOpen()) setOpen(false);
  });

  shell.setOpen = setOpen; shell.isOpen = isOpen; shell.panelMs = panelMs; shell.goTo = goTo;
  shell.lookingAt = lookingAt; shell.iconHTML = function (s) { return iconPolicy.createHTML(s); };
  shell.closeKeys = function (control) { shortcut(control, KEYS.close); };

  // ---- resizing the guide (styles/shell.css, "resizing the guide") ----
  // Drag the handle between the panels, or focus it and use the arrow keys
  // (Shift for bigger steps, Home/End for the limits); double-click resets.
  // The width is a custom property on <html>, set through the CSSOM (which
  // the CSP allows), remembered like the other display preferences, and
  // kept between the guide's minimum and what leaves the page its minimum.
  var resizer = document.querySelector('.panel-resizer');
  if (resizer) {
    var rootPx = function (name) {
      var v = getComputedStyle(d).getPropertyValue(name).trim();
      return v.endsWith('rem') ? parseFloat(v) * parseFloat(getComputedStyle(d).fontSize) : parseFloat(v);
    };
    var limits = function () {
      var min = rootPx('--assistant-min');
      var max = window.innerWidth - rootPx('--panel-min') - 3 * rootPx('--frame-gap');
      return { min: min, max: Math.max(min, max) };
    };
    var width = function () { return panel.getBoundingClientRect().width; };
    var describe = function (w) {
      var l = limits();
      resizer.setAttribute('aria-valuemin', String(Math.round(l.min)));
      resizer.setAttribute('aria-valuemax', String(Math.round(l.max)));
      resizer.setAttribute('aria-valuenow', String(Math.round(w)));
    };
    var setWidth = function (w, save) {
      var l = limits();
      w = Math.round(Math.min(l.max, Math.max(l.min, w)));
      d.style.setProperty('--assistant-width', w + 'px');
      describe(w);
      if (save) store(local, 'assistant-width', String(w));
    };
    // Has the visitor chosen a width? Only then is there a value of ours
    // on <html> to keep within the limits. Otherwise the width is the
    // stylesheet's default, which may follow the window: it must be left
    // alone, not measured and pinned (measuring it at load also raced
    // the stylesheet and pinned whatever width it had at that instant).

    var chosen = function () { return d.style.getPropertyValue('--assistant-width') !== ''; };
    var fit = function () { if (chosen()) setWidth(width(), false); else describe(width()); };
    var reset = function () {
      var a = readingAnchor();
      d.style.removeProperty('--assistant-width');
      store(local, 'assistant-width', null);
      keepPlace(a);
      describe(width());
    };

    var drag = null;
    resizer.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      e.preventDefault();
      resizer.setPointerCapture(e.pointerId);
      drag = { x: e.clientX, w: width(), anchor: readingAnchor(), frame: 0 };
      d.setAttribute('resizing', '');
    });
    resizer.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var x = e.clientX;
      if (x !== drag.x) drag.moved = true;
      cancelAnimationFrame(drag.frame);
      drag.frame = requestAnimationFrame(function () {
        setWidth(drag.w + (drag.x - x), false);   // the guide is on the right: left = wider
        keepPlace(drag.anchor);                    // the paragraph you were on stays put
      });
    });
    var stop = function () {
      if (!drag) return;
      cancelAnimationFrame(drag.frame);
      var moved = drag.moved;
      drag = null;
      d.removeAttribute('resizing');
      // only a real drag is a choice: a click on the border (or the two of
      // a double-click) must not pin the default width as the visitor's own
      if (moved) setWidth(width(), true);
    };
    resizer.addEventListener('pointerup', stop);
    resizer.addEventListener('pointercancel', stop);
    resizer.addEventListener('dblclick', reset);

    resizer.addEventListener('keydown', function (e) {
      var step = e.shiftKey ? 64 : 16, w = width(), l = limits(), a = readingAnchor();
      if (e.key === 'ArrowLeft') setWidth(w + step, true);
      else if (e.key === 'ArrowRight') setWidth(w - step, true);
      else if (e.key === 'Home') setWidth(l.min, true);
      else if (e.key === 'End') setWidth(l.max, true);
      else if (e.key === 'Enter') reset();
      else return;
      e.preventDefault();
      keepPlace(a);
    });

    // A smaller window may no longer fit a saved width: re-fit it (unsaved).
    window.addEventListener('resize', function () { if (isOpen()) fit(); });
    if (isOpen()) fit();
  }
})();
