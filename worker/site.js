/* What this site knows, and nothing about chat (WEB-33).

   Three operations -- search(), read(), list() -- over the site's own
   text. Whoever needs the site's content asks here: the assistant
   (worker/index.js gives this module to it as its source), and other AI
   tools through the MCP server (worker/mcp.js). A source is anything
   with search() and read(); this is the one for this site.

   The text comes from the build, never from a request:
   - dist/site/pages.json: every page, cut into sections at its h2
     headings (scripts/site-index.mjs, after each build);
   - dist/site/pieces.json: the case studies, from src/data/pieces.ts;
   - public/llms.txt: the summary of Cristian;
   - worker/knowledge.txt: what is true but not written on the pages (how
     the site is made, an at-a-glance for recruiters), one entry per "## "
     heading. Not published as a file, but anything in it can reach a
     reader through an answer or a search, so it holds only what is fine
     to say. */

import SUMMARY from '../public/llms.txt';
import EXTRA from './knowledge.txt';
import PIECES from '../dist/site/pieces.json';
import PAGES from '../dist/site/pages.json';

export const ORIGIN = 'https://cristianserrano.ar';
export const summary = SUMMARY;
export const pieces = PIECES;

const EXTRA_ENTRIES = EXTRA.split(/^## /m).filter((b) => b.trim()).map((b) => {
  const [head, ...rest] = b.split('\n');
  return { path: null, title: head.trim(), text: rest.join('\n').trim() };
});
// The at-a-glance entry is not searched: the assistant sends it with every
// question, next to the summary (notice period, languages, education,
// team sizes are what recruiters ask most, and keyword search misses them
// too easily: "when could he start?").
export const glance = EXTRA_ENTRIES.find((e) => e.title.startsWith('Cristian at a glance')) || null;

// A section's address is the page's plus #slug (the same slug() as the
// assistant's, which finds the heading on arrival).
export const slug = (h) => h.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/* The summary's own facts (llms.txt, "About": role, location, notice, work
   permit). The assistant always has them; anyone else has to find them. */
export const facts = {
  path: null, at: '/llms.txt', page: 'Summary', title: 'Cristian at a glance: role, location, availability, notice period, work permit, visa',
  text: (/^## About\n+([\s\S]*?)(?=\n## |$(?![\s\S]))/m.exec(SUMMARY) || [])[1]?.trim() || '',
};

/* A page by its short name: "Home", "About", or its title without the
   site's name. */
const SHORT = { '/': 'Home', '/about/': 'About', '/contact/': 'Contact' };
export function name(path) {
  const p = PAGES[path];
  return SHORT[path] || (p ? p.title.replace(/\s+-\s+Cristian Serrano$/, '') : null);
}

/** One page, whole: its sections in order ("intro" is what comes before
    the first heading). Null when the site has no such page. */
export function read(path) {
  const p = typeof path === 'string' ? PAGES[path.slice(0, 200)] : null;
  return p ? { path: path.slice(0, 200), title: p.title, name: name(path.slice(0, 200)), sections: p.sections } : null;
}

/** Every page with its sections' headings, and the case studies. */
export function list() {
  return {
    pages: Object.entries(PAGES).map(([path, p]) => ({
      path, name: name(path), title: p.title,
      sections: p.sections.filter((s) => s.heading !== 'intro').map((s) => ({ heading: s.heading, path: `${path}#${slug(s.heading)}` })),
    })),
    caseStudies: PIECES.map((p) => ({ path: `/work/${p.slug}/`, title: p.title, client: p.client, years: p.years, role: p.role, summary: p.label })),
  };
}

/* The search: every section of every page, plus the entries of
   knowledge.txt. Plain keyword search (BM25) over ~60 entries, inside the
   Worker: no index to host, no cost. Words are cut to their first 5
   letters, so "animation" finds "animated" and "designer" finds
   "designs". */
// A long section (Home's Experience) is cut at its ### subheadings into
// pieces of about ENTRY_CHARS, so a question about one role finds that
// role, not the whole CV.
const ENTRY_CHARS = 2500;
function cut(text) {
  if (text.length <= ENTRY_CHARS) return [text];
  const out = [];
  for (const part of text.split(/\n(?=### )/)) {
    if (out.length && out[out.length - 1].length + part.length < ENTRY_CHARS) out[out.length - 1] += '\n' + part;
    else out.push(part);
  }
  return out;
}
const ENTRIES = [
  ...Object.entries(PAGES).flatMap(([path, p]) => p.sections.flatMap((s) => cut(s.text).map((text, n, all) => ({
    path,
    // the section's own address, where it has one
    at: s.heading === 'intro' ? path : `${path}#${slug(s.heading)}`,
    page: name(path),
    title: (s.heading === 'intro' ? `${p.title} (${path})` : `${p.title} (${path}): ${s.heading}`) + (all.length > 1 ? ` (part ${n + 1} of ${all.length})` : ''),
    text,
  })))),
  ...EXTRA_ENTRIES.filter((e) => e !== glance),
  facts,
];
const STOP = new Set('a an and are as at be but by can did do does for from had has have he his how i if in is it its me my of on or so tell that the their them then there they this to was we were what when where which who why will with would you your about also just more some than very'.split(' '));
const terms = (s) => (s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').match(/[a-z0-9]+/g) || [])
  .filter((w) => w.length > 1 && !STOP.has(w)).map((w) => w.replace(/ie[sd]$/, 'y').slice(0, 5));   // studies, studied -> study
const DOCS = ENTRIES.map((e) => {
  const tf = new Map();
  // the title counts three times: it says what the entry is about
  for (const t of [...terms(e.title), ...terms(e.title), ...terms(e.title), ...terms(e.text)]) tf.set(t, (tf.get(t) || 0) + 1);
  return { tf, len: [...tf.values()].reduce((a, b) => a + b, 0) };
});
const AVG = DOCS.reduce((a, d) => a + d.len, 0) / DOCS.length;
const DF = new Map();
for (const d of DOCS) for (const t of d.tf.keys()) DF.set(t, (DF.get(t) || 0) + 1);
const FOUND_MAX = 4;          // entries per question
const FOUND_CHARS = 7000;     // and no more text than this

// Recruiters' words for what the pages call something else ("study" is
// also in every "case study"). Applied to the question only; stems.
const ALSO = {
  study: ['educa', 'degre', 'unive'], schoo: ['educa', 'unive'], colle: ['educa', 'unive'], degre: ['educa'], unive: ['educa'],
  tools: ['skill'], softw: ['tools', 'skill'], stack: ['tools', 'skill'], figma: ['tools', 'skill'], tech: ['skill'], techn: ['skill'],
  speak: ['langu'], hobby: ['hobbi', 'inter'], hobbi: ['inter'], anima: ['motio'], motio: ['anima'],
  manag: ['lead', 'team'], peopl: ['team', 'lead'], salar: ['compe'], pay: ['salar'], money: ['salar'],
  remot: ['hybri', 'offic'], start: ['notic'], avail: ['notic'], join: ['notic'], reloc: ['locat'], based: ['locat'], live: ['locat'],
  say: ['said', 'recom'], says: ['said', 'recom'], think: ['said', 'recom'], thoug: ['said', 'recom'], quote: ['said', 'recom'], testi: ['said', 'recom'], refer: ['recom', 'said'], boss: ['manag', 'said'],
  track: ['priva', 'recor'], cooki: ['priva'], save: ['priva', 'recor'], saved: ['priva', 'recor'], store: ['priva', 'recor'], data: ['priva', 'recor'], gdpr: ['priva'], delet: ['priva'],
};

/** The entries that best match a question, best first: each { path, at,
    page, title, text }, `at` the address of the section itself, and path and
    page null for an entry of knowledge.txt.
    `except` leaves one page out (the one a reader is already on); `max`
    and `chars` bound what comes back; `summary` lets the summary's facts in,
    for a reader who does not have them. */
export function search(question, { except = '', max = FOUND_MAX, chars = FOUND_CHARS, summary = false } = {}) {
  const asked = terms(String(question || ''));
  const q = [...new Set([...asked, ...asked.flatMap((t) => ALSO[t] || [])])];
  if (!q.length) return [];
  const scored = DOCS.map((d, i) => {
    let s = 0;
    for (const t of q) {
      const f = d.tf.get(t);
      if (!f) continue;
      const idf = Math.log(1 + (DOCS.length - DF.get(t) + 0.5) / (DF.get(t) + 0.5));
      s += idf * (f * 2.2) / (f + 1.2 * (0.25 + 0.75 * d.len / AVG));
    }
    return { i, s };
  }).filter((x) => x.s > 0 && ENTRIES[x.i].path !== except && (summary || ENTRIES[x.i] !== facts))
    .sort((a, b) => b.s - a.s);
  const picked = [];
  let total = 0;
  for (const { i } of scored) {
    if (picked.length >= max) break;
    const e = ENTRIES[i];
    if (total + e.text.length > chars) continue;
    picked.push(e); total += e.text.length;
  }
  return picked;
}

// Every word there is, for absent(): whole, since the search's five letters
// take "automotive" for "automation".
const WORDS = [...new Set(ENTRIES.flatMap((e) => `${e.title} ${e.text}`.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').match(/[a-z0-9]+/g) || []))];
/** The words of a query that are nowhere on the site, in any ending. */
export function absent(query) {
  const asked = String(query || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').match(/[a-z0-9]+/g) || [];
  return [...new Set(asked)].filter((w) => w.length > 2 && !STOP.has(w))
    .filter((w) => { const stem = w.slice(0, Math.max(4, w.length - 3)); return !WORDS.some((x) => x.startsWith(stem)); });
}
