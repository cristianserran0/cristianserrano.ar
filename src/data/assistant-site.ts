/* This site's side of the assistant: everything the app in src/assistant/
   is given (src/assistant/config.ts says what each part is for). The app
   knows nothing of Cristian or of these pages; this file is where it
   learns. The Worker's counterpart is worker/this-site.js.

   Read twice: in the browser, where Layout.astro hands `site` to the app,
   and at build time, where Layout.astro draws the blank state into the
   page with starters(). At build time there is no page to read, so the
   room and the case studies are empty there and only starters() is used. */

import { icons } from './icons';
// @ts-ignore: plain JavaScript, shared with the Worker
import { Q, written } from './assistant-answers.js';
import { type Config, type Option, type Specimen, type Written } from '../assistant/config';

interface Piece { slug: string; title: string; client: string; years: string; label: string; role: string; category: string; href: string; thumb?: string }
interface Room { kind: string; title?: string; label?: string; facts?: { role: string; time?: string; platforms: string } }

// The room the visitor is in and the featured case studies: the
// #guide-data block Layout.astro writes.
let data: { room: Room; pieces: Piece[]; specimens?: Record<string, Specimen> } = { room: { kind: 'other' }, pieces: [] };
if (typeof document !== 'undefined') {
  try { data = JSON.parse(document.getElementById('guide-data')!.textContent || ''); } catch { /* no data: the assistant still answers through the AI */ }
}
const room = data.room;
const pieces = data.pieces;

const client = (p: Piece) => p.client.replace(/^Globant \+ /, '');

// ---- the topics offered before the first question ----
// A question, no greeting. On a case study they are about that piece.
// Their answers are written ahead (assistant-answers.js), so asking one
// costs none of the AI allowance.
const Q_SPECIAL: string = Q.special, Q_ROLE: string = Q.role;
const Q_AI: string = Q.ai, Q_SYSTEMS: string = Q.systems, Q_LED: string = Q.led;

/** `piece`: the title of the case study the visitor is on, if they are on one. */
export function starters(piece?: string): { title: string; options: Option[] } {
  if (piece) {
    return { title: 'Curious about ' + piece + '?', options: [
      { q: Q_SPECIAL, title: 'Why it matters', icon: 'sparkle', short: 'Why does it matter?' },
      { q: Q_ROLE, title: 'His role', icon: 'about', short: 'What was his role?' },
    ] };
  }
  return { title: 'What would you like to know?', options: [
    { q: Q_AI, title: 'AI products', icon: 'sparkle', short: 'What has he built with AI?' },
    { q: Q_SYSTEMS, title: 'Design systems', icon: 'layers', short: 'Which design systems?' },
    { q: Q_LED, title: 'Leading teams', icon: 'people', short: 'How does he lead teams?' },
  ] };
}

const STARTERS = [Q_AI, Q_SYSTEMS, Q_LED];

// ---- written answers, in priority order (markdown, like the AI's) ----
// A list of case studies: linked when there are more than the three cards
// an answer shows; otherwise named, with the cards as the way in.
function pieceList(list: Piece[]) {
  const linked = list.length > 3;
  return list.map((p) => '- ' + (linked ? '[' + p.title + '](' + p.href + ')' : '**' + p.title + '**') + ', ' + client(p)).join('\n');
}
const pages = (list: Piece[]) => (list.length > 3 ? null : list.map((p) => p.href));
const NOW = written(Q.now, '') as Written;
const ANSWERS: (Written & { match: RegExp })[] = [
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
const FALLBACK = 'Without the AI I only know a few things: Cristian’s work, his CV, how to contact him, and how this site is built. These I can answer:';

/** What the assistant can say without the AI. */
function answer(q: string): Written {
  const t = q.trim();
  // the questions the panel offers: the same answers the Worker sends
  const ready = written(t, location.pathname);
  if (ready) return ready;
  if (room.kind === 'piece' && room.facts) {
    if (/\b(role|team|time|how long|platform)/i.test(t))
      return { md: 'On ' + room.title + ', Cristian’s role was **' + room.facts.role + '**.\n\n' +
        (room.facts.time ? '- **Time on it**: ' + room.facts.time + '\n' : '') + '- **Platforms**: ' + room.facts.platforms };
  }
  for (const a of ANSWERS) if (a.match.test(t)) return { read: a.read, md: a.md, see: a.see, cards: a.cards };
  return { md: FALLBACK, suggestions: STARTERS };
}

export const site: Partial<Config> = {
  placeholder: 'Ask about Cristian’s experience…',
  blank: starters(room.kind === 'piece' ? room.title : undefined),
  icons,
  // his LinkedIn, this site by its full address, and his email
  links: /^(https:\/\/(www\.)?linkedin\.com\/in\/cristianserrano\/?$|https:\/\/(www\.)?cristianserrano\.ar(\/|$)|mailto:cristianserrano@outlook\.com(\?|$))/,
  // the case studies, each with its opening image
  cards: pieces.map((p) => ({ href: p.href, title: p.title, sub: client(p), thumb: p.thumb })),
  answer,
  pageNames: { '/': 'Home', '/about/': 'About', '/contact/': 'Contact', '/work/this-site/': 'This site' },
  specimens: data.specimens || {},
};
