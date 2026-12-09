/* This site's side of the assistant: everything the app in src/assistant/
   is given (src/assistant/config.ts says what each part is for). The app
   knows nothing of Cristian or of these pages; this file is where it
   learns. The Worker's counterpart is worker/this-site.js.

   Read twice: in the browser, where Layout.astro hands `site` to the app,
   and at build time, where Layout.astro draws the blank state into the
   page with starters(). At build time there is no page to read, so the
   room and the case studies are empty there and only starters() is used. */

import { icons } from './icons';
import { listed, type Config, type Option, type Specimen, type Written } from '../assistant/config';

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

const byCategory = (re: RegExp) => pieces.filter((p) => re.test(p.category));
const client = (p: Piece) => p.client.replace(/^Globant \+ /, '');

// ---- the topics offered before the first question ----
// A question, no greeting. On a case study they are about that piece.
const Q_SPECIAL = 'What\u2019s special about this one?';
const Q_ROLE = 'What was his role?';
const Q_AI = 'What has Cristian designed with AI?';
const Q_SYSTEMS = 'Where has Cristian built design systems?';
const Q_LED = 'Where has Cristian led design teams?';

/** `piece`: the title of the case study the visitor is on, if they are on one. */
export function starters(piece?: string): { title: string; options: Option[] } {
  if (piece) {
    return { title: 'Curious about ' + piece + '?', options: [
      { q: Q_SPECIAL, title: 'Why it matters', icon: 'sparkle' },
      { q: Q_ROLE, title: 'His role', icon: 'about' },
    ] };
  }
  return { title: 'What would you like to know?', options: [
    { q: Q_AI, title: 'AI products', icon: 'sparkle' },
    { q: Q_SYSTEMS, title: 'Design systems', icon: 'layers' },
    { q: Q_LED, title: 'Leading teams', icon: 'people' },
  ] };
}

const Q_NOW = 'What is Cristian doing now?';
const STARTERS = [Q_AI, Q_SYSTEMS, Q_LED];
// (this site has a design system too, but it is no client's)
const systems = byCategory(/design system/i).filter((p) => p.slug !== 'this-site');
const led = byCategory(/leadership|operations/i);

// ---- written answers, in priority order (markdown, like the AI's) ----
// A list of case studies: linked when there are more than the three cards
// an answer shows; otherwise named, with the cards as the way in.
function pieceList(list: Piece[]) {
  const linked = list.length > 3;
  return list.map((p) => '- ' + (linked ? '[' + p.title + '](' + p.href + ')' : '**' + p.title + '**') + ', ' + client(p)).join('\n');
}
const pages = (list: Piece[]) => (list.length > 3 ? null : list.map((p) => p.href));
const NOW: Written = { read: '/',
  md: 'Cristian is **Head of Design at JustRelate**, in Munich, since December 2024, and is **looking for his next role**. There he:\n\n' +
      '- **Built and led the design team**, reporting directly to the CEO\n' +
      '- **Envisioned one platform** around JR Home\n' +
      '- **Led JR Coworker**, a multi-level AI assistant, from the website through the platform into each product\n\n' +
      'The rest is in his [CV](/).' };
const AI: Written = { read: '/',
  md: 'Two things: one at work, and the one you are using now.\n\n' +
      '- **JR Coworker**, at JustRelate: a multi-level AI assistant that helps people from the website, through the platform, and into each product.\n' +
      '- **This assistant**: it answers from the site’s own text, on a free AI model, and shows what it read.\n\n' +
      'How the assistant is made is in [This site](/work/this-site/).' };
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
  if (room.kind === 'piece' && room.facts) {
    if (t === Q_SPECIAL) return { md: room.label || '' };
    if (t === Q_ROLE || /\b(role|team|time|how long|platform)/i.test(t))
      return { md: 'On ' + room.title + ', Cristian’s role was **' + room.facts.role + '**.\n\n' +
        (room.facts.time ? '- **Time on it**: ' + room.facts.time + '\n' : '') + '- **Platforms**: ' + room.facts.platforms };
  }
  if (t === Q_NOW) return NOW;
  if (t === Q_AI) return AI;
  if (t === Q_SYSTEMS && systems.length) return { read: '/', md: 'Cristian has built design systems **from the ground up** at ' + listed(systems.map(client).map((c) => '**' + c + '**')) + ':\n\n' + pieceList(systems), see: pages(systems) };
  if (t === Q_LED && led.length) return { read: '/', md: 'Where Cristian **led teams** and set up how design works:\n\n' + pieceList(led), see: pages(led) };
  for (const a of ANSWERS) if (a.match.test(t)) return { read: a.read, md: a.md, see: a.see, cards: a.cards };
  return { md: FALLBACK, suggestions: STARTERS };
}

export const site: Partial<Config> = {
  placeholder: 'Ask about Cristian’s work or CV…',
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
