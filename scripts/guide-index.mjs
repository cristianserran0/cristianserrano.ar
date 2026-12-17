/* The guide's page index: what's on every page, so the AI knows what the
 * visitor is looking at.
 *
 * Runs after `astro build`. Reads each built page's <main>, cuts it into
 * sections at its h2 headings (the part before the first h2 is "intro"),
 * and writes dist/guide/pages.json:
 *   { "/work/x/": { title, sections: [{ heading, text }, ...] }, ... }
 * worker/index.js bundles that file and, for each question, adds the
 * section the visitor is reading (plus the page's outline) to the model's
 * instructions. The text always comes from here, never from the browser,
 * so a visitor can't feed the AI "page content" of their own.
 *
 * No HTML parser dependency: the pages are our own, simple, well-formed
 * markup, and only text is needed.
 */
import fs from 'fs';
import path from 'path';

const DIST = 'dist';
// Characters per section, a guard against a runaway page, not a budget:
// it was 3,000, which cut Home's Experience in the middle of Google and
// left every earlier role unknown to the assistant. (The Worker decides how
// much of the index goes into a prompt.)
const MAX_SECTION = 20000;

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', mdash: '—', ndash: '–', hellip: '…', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“' };
const decode = (s) => s
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m);

function textOf(html) {
  return decode(html
    .replace(/<(script|style|svg|noscript)[\s\S]*?<\/\1>/gi, '')
    .replace(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, (_, href, t) => '[' + t.replace(/<[^>]+>/g, '') + '](' + href + ')')
    .replace(/<img[^>]*alt="([^"]+)"[^>]*>/gi, ' [image: $1] ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<li[^>]*>/gi, '\n- ')
    // (a heading under a heading keeps its level: on the CV a job is an h3 and
    //  its employer, or each client at one employer, an h4; the search cuts at ###)
    .replace(/<h3[^>]*>/gi, '\n\n### ')
    .replace(/<h[4-6][^>]*>/gi, '\n\n#### ')
    .replace(/<\/(p|h[1-6]|li|blockquote|figcaption|dt|dd|div|section|article|header)>/gi, '\n')
    .replace(/<[^>]+>/g, ''))
    .replace(/[ \t ]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// What an experiment adds (data-trial) is hidden until it is chosen, and
// repeats what the page says: not counted, not indexed.
const TRIAL = /<(p|dl|figure|span)\b[^>]*\bdata-trial\b[\s\S]*?<\/\1>/gi;

// A figure drawn for both modes is in the markup twice (PieceFigure.astro),
// with one description: the light one's is kept.
const DARK = /<picture\b[^>]*\bdata-scheme="dark"[\s\S]*?<\/picture>/gi;

function pages(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? pages(p) : e.name === 'index.html' ? [p] : [];
  });
}

// A case study's reading time is written into the page here, so it is
// there without script (and for the index below, and other tools). The
// same count as public/js/reading-time-estimation.js, which fills it only
// where this has not: the words of the content at 150 a minute, quotes left out.
for (const file of pages(DIST)) {
  const html = fs.readFileSync(file, 'utf8'), slot = '<span id="reading-time"></span>';
  if (!html.includes(slot)) continue;
  const main = ((html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i) || [])[1] || '')
    .replace(TRIAL, ' ').replace(/<(template|script|style|blockquote)\b[\s\S]*?<\/\1>/gi, ' ');
  const words = decode(main.replace(/<[^>]+>/g, ' ')).split(/\s+/).filter(Boolean).length;
  const mins = Math.ceil(words / 150);
  // (one minute is "1 min. read")
  fs.writeFileSync(file, html.replace(slot + (mins === 1 ? ' mins.' : ''), '<span id="reading-time">' + mins + '</span>' + (mins === 1 ? ' min.' : '')));
}

const index = {};
for (const file of pages(DIST)) {
  const route = '/' + path.relative(DIST, path.dirname(file)).split(path.sep).filter(Boolean).join('/') + (file === path.join(DIST, 'index.html') ? '' : '/');
  const html = fs.readFileSync(file, 'utf8');
  if (/<meta name="robots" content="noindex"/.test(html)) continue;   // the styleguide, 404
  // (a <template> is not on the page until a script puts it there: a
  //  piece's card on Home repeats what that piece's own page says)
  const main = ((html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i) || [])[1] || '').replace(TRIAL, '').replace(DARK, '').replace(/<template\b[\s\S]*?<\/template>/gi, '');
  if (!main) continue;
  const title = decode((html.match(/<title>([^<]*)<\/title>/i) || [])[1] || route).trim();
  const parts = main.split(/<h2\b[^>]*>/i);
  const sections = [];
  const intro = textOf(parts[0]);
  if (intro) sections.push({ heading: 'intro', text: intro.slice(0, MAX_SECTION) });
  for (const part of parts.slice(1)) {
    const [h, ...rest] = part.split(/<\/h2>/i);
    const heading = textOf(h).replace(/\s+/g, ' ');
    const text = textOf(rest.join(''));
    if (heading || text) sections.push({ heading, text: text.slice(0, MAX_SECTION) });
  }
  index[route] = { title, sections };
}

fs.mkdirSync(path.join(DIST, 'guide'), { recursive: true });
fs.writeFileSync(path.join(DIST, 'guide', 'pages.json'), JSON.stringify(index));
// The same text for AI search engines: /llms-full.txt, every page in full,
// next to the hand-written summary in /llms.txt. Generated, so it can
// never go out of date.
const SITE = 'https://cristianserrano.ar';
const order = Object.keys(index).sort((a, b) => (a === '/' ? -1 : b === '/' ? 1 : a.localeCompare(b)));
const full = [
  '# Cristian Serrano — full text of cristianserrano.ar',
  '',
  '> Every page of the site in plain text, generated at build time. The short summary is ' + SITE + '/llms.txt.',
  '',
  ...order.flatMap((route) => {
    const p = index[route];
    return ['', '---', '', '# ' + p.title, '', 'URL: ' + SITE + route, '',
      ...p.sections.flatMap((sec) => (sec.heading === 'intro' ? [sec.text, ''] : ['## ' + sec.heading, '', sec.text, '']))];
  }),
].join('\n');
fs.writeFileSync(path.join(DIST, 'llms-full.txt'), full.replace(/\]\(\//g, '](' + SITE + '/'));

// The recruiter facts the assistant knows (worker/knowledge.txt, "Cristian at a
// glance": role, location, notice period, work permit, employers and
// clients) are public, so AI search engines get them too: added to the end
// of /llms.txt and the top of /llms-full.txt. One source, kept in the
// knowledge base; the hand-written /llms.txt stays as it is in public/.
const knowledge = fs.readFileSync(new URL('../worker/knowledge.txt', import.meta.url), 'utf8');
const at = knowledge.indexOf('## Cristian at a glance');
const next = at < 0 ? -1 : knowledge.indexOf('\n## ', at + 1);
const glance = at < 0 ? '' : knowledge.slice(at, next < 0 ? undefined : next).trim();
if (glance) {
  const llms = path.join(DIST, 'llms.txt');
  fs.writeFileSync(llms, fs.readFileSync(llms, 'utf8').trimEnd() + '\n\n' + glance + '\n');
  const fullPath = path.join(DIST, 'llms-full.txt');
  const text = fs.readFileSync(fullPath, 'utf8').split('\n');
  fs.writeFileSync(fullPath, [...text.slice(0, 4), glance, '', ...text.slice(4)].join('\n'));
}

// public/llms.txt is hand-written (the assistant reads it too), so its heading
// must say the role src/data/profile.json says; the build stops if not.
const profile = JSON.parse(fs.readFileSync(new URL('../src/data/profile.json', import.meta.url), 'utf8'));
const head = fs.readFileSync(new URL('../public/llms.txt', import.meta.url), 'utf8').split('\n')[0];
if (!head.includes(`${profile.role} · ${profile.focus}`)) { console.error(`✗ public/llms.txt heading doesn't match src/data/profile.json ("${profile.role} · ${profile.focus}")`); process.exit(1); }

// /version.json: which build this is, for the alpha preview to notice a
// new one and reload (public/js/alpha-refresh.js). Cloudflare's build sets
// the commit; locally, the build time.
fs.writeFileSync(path.join(DIST, 'version.json'), JSON.stringify({ version: process.env.WORKERS_CI_COMMIT_SHA || String(Date.now()) }));

const n = Object.keys(index).length;
const s = Object.values(index).reduce((a, p) => a + p.sections.length, 0);
console.log(`✓ guide index: ${n} pages, ${s} sections -> dist/guide/pages.json, dist/llms-full.txt`);
