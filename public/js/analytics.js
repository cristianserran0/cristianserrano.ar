/* /analytics/ (Activity): reads /api/analytics (worker/visits.js) and fills the
   page (src/pages/analytics.astro, csds/scoped/analytics.css). Built with
   DOM nodes and textContent only: what visitors typed is shown, never run.

   The days control asks again without reloading the page and keeps the
   choice in the address (?days=). Lists sort by a click on a column's
   header; the second click turns the order around. */
(function () {
  var range = document.querySelector('[data-analytics-range]');
  var days = parseInt(new URLSearchParams(location.search).get('days'), 10) || 30;

  function slot(name) { return document.querySelector('[data-analytics="' + name + '"]'); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }
  function empty(name, text) { var s = slot(name); s.textContent = ''; s.appendChild(el('p', 'analytics-empty', text || 'Nothing yet.')); }
  function when(at) { return at ? at.replace('T', ' ').slice(0, 16) : ''; }
  function day(d) { return new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); }
  function lastDays(n) { return 'the last ' + n + ' days'; }
  /* Every part keeps its shape in every state. While fetching, each draws
     skeletons (LOADING). When the data can't be read, each says so in
     place of its own empty note (note): the cards show "–", the lists
     their headers, the chart its baseline. */
  var note = null;
  function say(text) { return note || text; }
  var NOTHING = { totals: {}, daily: [], origins: [], originPages: [], countries: [], countryPages: [], originCountries: [], pages: [], more: [], questions: [] };
  // while fetching: every part draws its skeleton (skeleton.css)
  var LOADING = { totals: null, daily: null, origins: null, originPages: [], countries: null, countryPages: [], originCountries: [], pages: null, more: null, questions: null };
  function bone(short) {
    var b = el('span', 'skeleton', '\u00a0');
    b.setAttribute('aria-hidden', 'true');
    if (short) b.setAttribute('data-length', 'short');
    return b;
  }
  var status = document.querySelector('[data-analytics-status]');
  function pct(n, of) { return of ? Math.round((n / of) * 100) + '%' : '–'; }
  function stacked(main, sub) {
    var span = el('span');
    span.appendChild(document.createTextNode(main || ''));
    if (sub) span.appendChild(el('small', null, sub));
    return span;
  }
  // where a visit came from, as I'd say it
  var DOCS = { cv: 'CV', letter: 'Cover letters', pdf: 'Portfolio PDF', direct: 'Direct' };
  function origin(o) { return DOCS[o] || o.replace(/^www\./, ''); }
  // a country's name from its two-letter code, in English (WEB-70)
  var NAMES = window.Intl && Intl.DisplayNames ? new Intl.DisplayNames(['en'], { type: 'region' }) : null;
  function country(c) {
    if (!c) return 'Unknown';
    try { return NAMES ? NAMES.of(c) : c; } catch (e) { return c; }
  }
  // a row that opens to the lines under it (Origins, Countries)
  function opens(label, lines) {
    if (!lines.length) return label;
    var det = el('details', 'analytics-more');
    det.appendChild(el('summary', null, label));
    var ul = el('ul');
    lines.forEach(function (l) { ul.appendChild(el('li', null, l)); });
    det.appendChild(ul);
    return det;
  }

  /* A list. Each column: { label, value: key or function, number,
     newest (sorts newest first), sort: key or function giving what to
     sort by (none: not sortable) }. by: the first sort and its direction.
     none: what the list says when the range has nothing; it keeps its
     frame and headers, so the page holds its shape. */
  function table(name, rows, cols, by, none) {
    var s = slot(name);
    var loading = rows === null;
    if (loading) rows = [];
    var order = rows.length ? by || null : null;
    function key(c, r) { return typeof c.sort === 'function' ? c.sort(r) : r[c.sort]; }
    function draw() {
      s.textContent = '';
      var list = rows.slice();
      if (order) {
        var c = cols[order.col], dir = order.dir === 'ascending' ? 1 : -1;
        list.sort(function (a, b) {
          var x = key(c, a), y = key(c, b);
          if (x === y) return 0;
          if (x === null || x === undefined) return 1;
          if (y === null || y === undefined) return -1;
          return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))) * dir;
        });
      }
      var t = el('table', 'data-table'), head = el('tr');
      cols.forEach(function (c, i) {
        var th = el('th');
        th.scope = 'col';
        if (c.number) th.setAttribute('data-number', '');
        if (c.sort === undefined || !rows.length) th.textContent = c.label;
        else {
          var b = el('button', null, c.label);
          b.type = 'button';
          if (order && order.col === i) {
            th.setAttribute('aria-sort', order.dir);
            b.appendChild(el('span', null, order.dir === 'ascending' ? '↑' : '↓')).setAttribute('aria-hidden', 'true');
          }
          b.addEventListener('click', function () {
            var first = c.number || c.newest ? 'descending' : 'ascending';
            order = { col: i, dir: order && order.col === i ? (order.dir === 'ascending' ? 'descending' : 'ascending') : first };
            draw();
            s.querySelectorAll('th button')[i].focus();
          });
          th.appendChild(b);
        }
        head.appendChild(th);
      });
      var thead = el('thead'); thead.appendChild(head); t.appendChild(thead);
      var body = el('tbody');
      list.forEach(function (r) {
        var tr = el('tr');
        cols.forEach(function (c) {
          var td = el('td'); if (c.number) td.setAttribute('data-number', '');
          var v = typeof c.value === 'function' ? c.value(r) : r[c.value];
          if (v instanceof Node) td.appendChild(v); else td.textContent = v === null || v === undefined ? '' : String(v);
          tr.appendChild(td);
        });
        body.appendChild(tr);
      });
      // loading: three rows of skeletons, counts short
      if (loading) {
        for (var k = 0; k < 3; k++) {
          var row = el('tr');
          cols.forEach(function (c) { var td = el('td'); if (c.number) td.setAttribute('data-number', ''); td.appendChild(bone(c.number)); row.appendChild(td); });
          body.appendChild(row);
        }
      }
      // nothing in this range: the list keeps its frame and headers, and says so
      else if (!list.length) {
        var tr = el('tr'), td = el('td', 'analytics-none', say(none || 'Nothing in this range.'));
        td.colSpan = cols.length; tr.appendChild(td); body.appendChild(tr);
      }
      t.appendChild(body); s.appendChild(t);
    }
    draw();
  }

  // ---- how it's going ----
  function cards(t) {
    var dl = slot('totals'); dl.textContent = '';
    if (t === null) {
      ['Visits', 'Got in touch', 'Questions', 'Helpful'].forEach(function (label) {
        var g = el('div');
        g.appendChild(el('dt', null, label));
        var v = el('dd'); v.appendChild(bone(true)); g.appendChild(v);
        var c = el('dd'); c.appendChild(bone()); g.appendChild(c);
        dl.appendChild(g);
      });
      return;
    }
    var rated = (t.up || 0) + (t.down || 0);
    [
      ['Visits', t.visits || 0, t.visits ? (t.documents || 0) + ' from my documents' + (t.cv ? ', ' + t.cv + ' opened the CV' : '') : 'None in ' + lastDays(days)],
      ['Got in touch', t.touched || 0, t.visits ? pct(t.touched || 0, t.visits) + ' of visits' : 'No visits to count'],
      ['Questions', t.questions || 0, t.questions ? 'in ' + (t.chats || 0) + (t.chats === 1 ? ' chat' : ' chats') : 'None asked'],
      ['Helpful', rated ? (t.up || 0) + ' of ' + rated : '–', rated ? (t.down || 0) + ' not helpful' : 'No ratings yet'],
    ].forEach(function (c) {
      if (note) { c[1] = '–'; c[2] = note; }
      var g = el('div');
      g.appendChild(el('dt', null, c[0]));
      g.appendChild(el('dd', null, c[1]));
      g.appendChild(el('dd', null, c[2]));
      dl.appendChild(g);
    });
  }

  /* Visits by day: one bar per day, every day of the range (a quiet day
     is an empty slot, not a missing one).
     - Height: gridlines at clean steps (1, 2, 5, 10, 20, 50…), at most
       three above the baseline, numbered in a column at the left; the top
       line is the first step at or over the busiest day.
     - Time: as many dates under the bars as fit, one per 80px or so,
       spread evenly, always the first and the last.
     Each bar names its day and count in a tooltip; the chart as a whole
     is summarised for screen readers. Redrawn when its width changes. */
  var lastDaily = null;
  function step(most) {
    var steps = [1, 2, 5], scale = 1;
    for (;;) {
      for (var k = 0; k < steps.length; k++) if (steps[k] * scale * 3 >= most) return steps[k] * scale;
      scale *= 10;
    }
  }
  function chart(daily) {
    lastDaily = daily;
    var box = document.querySelector('[data-analytics-chart]'); box.textContent = '';
    if (daily === null) {
      box.removeAttribute('role'); box.removeAttribute('aria-label');
      var wait = el('div', 'bar-chart-bars'); wait.appendChild(bone()); box.appendChild(wait);
      return;
    }
    var counts = {}; daily.forEach(function (d) { counts[d.day] = d.visits; });
    var list = [], most = 0, total = 0;
    for (var i = days - 1; i >= 0; i--) {
      var d = new Date(Date.now() - i * 864e5).toISOString().slice(0, 10);
      var n = counts[d] || 0; list.push([d, n]); most = Math.max(most, n); total += n;
    }
    var bars = el('div', 'bar-chart-bars');
    if (!total) {
      // an empty range keeps the chart's height, with the baseline and a note
      box.setAttribute('role', 'img');
      box.setAttribute('aria-label', say('No visits in ' + lastDays(days) + '.'));
      bars.appendChild(el('p', 'analytics-none', say('No visits in ' + lastDays(days) + '.')));
      box.appendChild(bars);
      return;
    }
    box.setAttribute('role', 'img');
    box.setAttribute('aria-label', 'Visits by day, ' + day(list[0][0]) + ' to ' + day(list[list.length - 1][0]) + ': ' + total + ' in all, at most ' + most + ' in a day.');

    var unit = step(most), top = Math.ceil(most / unit) * unit;
    // the lines behind the bars, their numbers in a column of their own at
    // the left, so no bar covers them (CSSOM positions: the CSP allows them)
    var scale = el('div', 'bar-chart-scale');
    scale.setAttribute('aria-hidden', 'true');
    for (var v = 0; v <= top; v += unit) {
      var at = (v / top) * 100 + '%';
      var tick = el('span', null, v); tick.style.bottom = at; scale.appendChild(tick);
      if (!v) continue;
      var line = el('span', 'bar-chart-gridline'); line.style.bottom = at; bars.appendChild(line);
    }
    box.appendChild(scale);
    list.forEach(function (p) {
      // the tooltip belongs to the bar itself, so it shows just above it
      var bar = el('span', 'bar-chart-bar');
      var fill = el('span');
      fill.setAttribute('data-tooltip', 'top');
      fill.setAttribute('aria-label', day(p[0]) + ': ' + p[1] + (p[1] === 1 ? ' visit' : ' visits'));
      fill.style.height = (p[1] / top) * 100 + '%';
      bar.appendChild(fill);
      bars.appendChild(bar);
    });
    box.appendChild(bars);

    // dates: as many as fit, evenly spread, first and last always
    var axis = el('div', 'bar-chart-axis');
    axis.setAttribute('aria-hidden', 'true');
    var width = bars.getBoundingClientRect().width || 600;
    var fit = Math.max(2, Math.min(list.length, Math.floor(width / 80)));
    var picks = {};
    for (var t = 0; t < fit; t++) picks[Math.round((t * (list.length - 1)) / (fit - 1))] = true;
    Object.keys(picks).forEach(function (k) {
      k = Number(k);
      var label = el('span', null, day(list[k][0]));
      if (k === 0) label.setAttribute('data-edge', 'start');
      else if (k === list.length - 1) label.setAttribute('data-edge', 'end');
      else label.style.left = ((k + 0.5) / list.length) * 100 + '%';
      axis.appendChild(label);
    });
    box.appendChild(axis);
  }
  // a new width can fit more or fewer dates
  var chartBox = document.querySelector('[data-analytics-chart]'), chartWidth = 0;
  if (window.ResizeObserver) new ResizeObserver(function (e) {
    var w = Math.round(e[0].contentRect.width);
    if (Math.abs(w - chartWidth) > 40 && lastDaily) { chartWidth = w; chart(lastDaily); }
    else if (!chartWidth) chartWidth = w;
  }).observe(chartBox);

  // ---- where they came from ----
  function origins(d) {
    var read = {};
    d.originPages.forEach(function (p) { (read[p.origin] = read[p.origin] || []).push(p.path + ' · ' + p.visits); });
    // then the countries its visits came from
    d.originCountries.forEach(function (c) { (read[c.origin] = read[c.origin] || []).push(country(c.country) + ' · ' + c.visits); });
    table('origins', d.origins, [
      { label: 'Origin', sort: function (r) { return origin(r.origin); }, value: function (r) {
        return opens(origin(r.origin), read[r.origin] || []);
      } },
      { label: 'Visits', sort: 'visits', number: true, value: 'visits' },
      { label: 'Got in touch', sort: 'touched', number: true, value: function (r) { return r.touched || 0; } },
    ], { col: 1, dir: 'descending' }, 'No visits in ' + lastDays(days) + '.');
  }

  // ---- where they were (WEB-70): Unknown sorts last either way ----
  function countries(d) {
    var read = {};
    d.countryPages.forEach(function (p) { (read[p.country] = read[p.country] || []).push(p.path + ' · ' + p.visits); });
    table('countries', d.countries, [
      { label: 'Country', sort: function (r) { return r.country ? country(r.country) : null; }, value: function (r) {
        return opens(country(r.country), read[r.country] || []);
      } },
      { label: 'Visits', sort: function (r) { return r.country ? r.visits : null; }, number: true, value: 'visits' },
      { label: 'Got in touch', sort: function (r) { return r.country ? r.touched || 0 : null; }, number: true, value: function (r) { return r.touched || 0; } },
    ], { col: 1, dir: 'descending' }, 'No visits in ' + lastDays(days) + '.');
  }

  // ---- what they read ----
  function reading(d) {
    table('pages', d.pages, [
      { label: 'Page', sort: 'path', value: 'path' },
      { label: 'Views', sort: 'views', number: true, value: 'views' },
      { label: 'Visits', sort: 'visits', number: true, value: 'visits' },
      { label: 'Read to the end', number: true, sort: function (r) { return r.visits ? r.ended / r.visits : 0; }, value: function (r) { return pct(r.ended, r.visits); } },
    ], { col: 1, dir: 'descending' }, 'No pages read in ' + lastDays(days) + '.');
    table('more', d.more, [
      { label: 'Read more', sort: 'detail', value: 'detail' },
      { label: 'Page', sort: 'path', value: 'path' },
      { label: 'Opened', sort: 'opened', number: true, value: 'opened' },
    ], { col: 2, dir: 'descending' }, 'No “Read more” opened in ' + lastDays(days) + '.');
  }

  /* ---- Chats: one card per conversation, newest first ----
     A chat is one conversation in the assistant (its id from the package assistant);
     questions from before chats had ids are grouped by visit.
     - Header: when it started, where that visitor came from, and the page
       it was asked on (a link). A 👎 or an unanswered question shows there
       in white: those are the chats to act on (worker/knowledge.txt).
     - Each turn: the question, then the start of the answer (three lines,
       "Show all" for the rest), then its rating and reasons.
     - "Needs a look" keeps only the chats to act on. Ten at a time. */
  var PAGES = { '/': 'Home', '/about/': 'About', '/contact/': 'Contact', '/side-projects/': 'Side projects', '/work/this-site/': 'This site', '/work/einbuergerungstest/': 'Einbürgerungstest simulator' };
  function pageName(path) {
    if (PAGES[path]) return PAGES[path];
    var m = /^\/work\/([^/]+)\/$/.exec(path || '');
    if (!m) return path || '';
    var w = m[1].replace(/-/g, ' ');
    return w[0].toUpperCase() + w.slice(1);
  }
  function stamp(at) {
    if (!at) return '';
    var d = new Date(at);
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + ', ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  }
  var chatList = null, chatFilter = 'all', chatShown = 10;
  var filterBox = document.querySelector('[data-chat-filter]');
  filterBox.addEventListener('click', function (e) {
    var b = e.target.closest('[data-filter]');
    if (!b || !chatList) return;
    chatFilter = b.getAttribute('data-filter'); chatShown = 10;
    drawChats();
  });
  function needsLook(c) { return c.down || c.none; }

  function chats(questions) {
    var s = slot('chats'); s.textContent = '';
    if (questions === null) {
      chatList = null;
      var wait = el('ol', 'analytics-chats');
      for (var k = 0; k < 2; k++) {
        var card = el('li', 'analytics-chat');
        var head = el('p', 'analytics-chat-head'); head.appendChild(bone(true)); card.appendChild(head);
        var lines = el('ol');
        [0, 1].forEach(function () { var li = el('li'); li.appendChild(bone()); lines.appendChild(li); });
        card.appendChild(lines);
        wait.appendChild(card);
      }
      s.appendChild(wait);
      return;
    }
    var by = {}, order = [];
    questions.forEach(function (q) { if (!by[q.chat]) { by[q.chat] = []; order.push(q.chat); } by[q.chat].push(q); });
    chatList = order.reverse().map(function (id) {
      var qs = by[id];
      return {
        qs: qs,
        down: qs.filter(function (q) { return q.rating === 'down'; }).length,
        none: qs.filter(function (q) { return !q.answer; }).length,
      };
    });
    drawChats();
  }

  function drawChats() {
    var s = slot('chats'); s.textContent = '';
    var look = chatList ? chatList.filter(needsLook).length : 0;
    filterBox.querySelectorAll('[data-filter]').forEach(function (b) {
      var f = b.getAttribute('data-filter');
      b.setAttribute('aria-pressed', String(f === chatFilter));
      b.textContent = (f === 'all' ? 'All' : 'Needs a look') + (chatList ? ' · ' + (f === 'all' ? chatList.length : look) : '');
    });
    var list = (chatList || []).filter(function (c) { return chatFilter === 'all' || needsLook(c); });
    if (!list.length) {
      s.appendChild(el('div', 'analytics-chat analytics-none', say(chatFilter === 'all'
        ? 'No questions to the assistant in ' + lastDays(days) + '.'
        : 'Nothing to look at: every answer in ' + lastDays(days) + ' was given, and none was marked unhelpful.')));
      return;
    }
    var ol = el('ol', 'analytics-chats');
    list.slice(0, chatShown).forEach(function (c) { ol.appendChild(chatCard(c)); });
    s.appendChild(ol);
    if (list.length > chatShown) {
      var more = el('button', 'button analytics-more-chats', 'Show more · ' + (list.length - chatShown) + ' left');
      more.type = 'button';
      more.setAttribute('data-type', 'outlined');
      more.addEventListener('click', function () { chatShown += 10; drawChats(); });
      s.appendChild(more);
    }
  }

  function chatCard(c) {
    var first = c.qs[0];
    var item = el('li', 'analytics-chat');
    var head = el('p', 'analytics-chat-head');
    head.appendChild(el('span', null, stamp(first.at)));
    if (first.origin) head.appendChild(el('span', null, 'from ' + origin(first.origin)));
    if (first.country) head.appendChild(el('span', null, country(first.country)));
    var on = el('span', null, 'on ');
    var link = el('a', null, pageName(first.path) + (first.heading && first.heading !== 'intro' ? ' · ' + first.heading : ''));
    link.href = first.path || '/';
    on.appendChild(link);
    head.appendChild(on);
    if (c.down) head.appendChild(el('span', 'analytics-flag', c.down + ' 👎'));
    if (c.none) head.appendChild(el('span', 'analytics-flag', c.none + ' unanswered'));
    item.appendChild(head);

    var turns = el('ol', 'analytics-turns');
    c.qs.forEach(function (q) {
      var li = el('li');
      li.appendChild(el('p', 'analytics-question', q.question));
      if (q.answer) {
        var ans = el('p', 'analytics-reply', q.answer);
        li.appendChild(ans);
        // "Show all" only where the answer runs past its three lines
        requestAnimationFrame(function () {
          if (ans.scrollHeight <= ans.clientHeight + 1) return;
          var all = el('button', 'analytics-show', 'Show all');
          all.type = 'button';
          all.setAttribute('aria-expanded', 'false');
          all.addEventListener('click', function () {
            var open = ans.toggleAttribute('data-open');
            all.textContent = open ? 'Show less' : 'Show all';
            all.setAttribute('aria-expanded', String(open));
          });
          ans.after(all);
        });
        if (q.outcome === 'written') li.appendChild(el('p', 'analytics-flag', 'Written answer: no AI used'));
      } else {
        li.appendChild(el('p', 'analytics-reply analytics-flag', 'No answer (' + ({ quota: 'daily limit reached', rate: 'too many questions', model: 'the AI failed' }[q.outcome] || q.outcome) + ')'));
      }
      if (q.rating) {
        var reasons = []; try { reasons = JSON.parse(q.reasons || '[]'); } catch (x) {}
        var rate = el('p', 'analytics-rating');
        rate.appendChild(el('span', null, q.rating === 'up' ? '👍 Helpful' : '👎 Not helpful'));
        reasons.forEach(function (r) { rate.appendChild(el('span', 'analytics-reason', r)); });
        if (q.note) rate.appendChild(el('span', null, '“' + q.note + '”'));
        li.appendChild(rate);
      }
      turns.appendChild(li);
    });
    item.appendChild(turns);
    return item;
  }

  function fill(d) {
    cards(d.totals);
    chart(d.daily);
    origins(d);
    countries(d);
    reading(d);
    chats(d.questions);
  }

  function load() {
    range.querySelectorAll('[data-days]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-days') === String(days)));
    });
    status.hidden = true;
    var main = document.querySelector('main');
    main.setAttribute('aria-busy', 'true');
    note = null; fill(LOADING);
    fetch('/api/analytics?days=' + days, { credentials: 'same-origin' }).then(function (res) {
      if (!res.ok) throw new Error(String(res.status));
      return res.json();
    }).then(function (d) { note = null; fill(d); }).catch(function () {
      note = 'Not available'; fill(NOTHING);
      status.hidden = false;
    }).then(function () { main.removeAttribute('aria-busy'); });
  }

  range.addEventListener('click', function (e) {
    var b = e.target.closest('[data-days]');
    if (!b) return;
    days = parseInt(b.getAttribute('data-days'), 10);
    history.replaceState(null, '', '?days=' + days);
    load();
  });
  load();
})();
