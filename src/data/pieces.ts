/* The pieces: one entry per case study, written once and read everywhere
   -- Home (under their position, src/data/positions.ts), each piece's
   opening and its card on Home, and the assistant (also as plain data
   for its AI: /site/pieces.json).

   `label` is one sentence, FIRST person like the rest of the site
   ("I built…"), or with no subject at all. DRAFTS, adapted from each
   page's meta description -- rewrite them in your own words.
   The assistant and the search-engine data talk ABOUT Cristian, so they take
   the label through aboutCristian() below: "I built…" -> "Cristian built…".

   Order matters: it is the order the featured pieces are listed in,
   on Home and when the assistant names them. */
import type { ImageMetadata } from 'astro';
import justrelateHero from '../assets/work/justrelate-head-of-design/hero.png';
import justrelateCover from '../assets/work/justrelate-head-of-design/cover.png';
import kaiaCover from '../assets/work/work3-cover.png';
import kaiaActivationHero from '../assets/work/kaia-health-activation/hero.png';
import googleCover from '../assets/work/work1-cover.png';
import openbankCover from '../assets/work/work2-cover.png';
import kaiaHero from '../assets/work/kaia-health-kinetic-design-system/hero-img.png';
import googleHero from '../assets/work/google-small-business-advisors/hero.jpg';
import openbankHero from '../assets/work/openbank-design-system/openbank-cover.png';
import insurancesHero from '../assets/work/openbank-insurances/hero.png';
import virtstartHero from '../assets/work/focusfreak-virtstart/hero.png';
import testHero from '../assets/work/einbuergerungstest/hero.png';
import thisSiteHero from '../assets/work/this-site/hero-2026-12.png';   // hero.png beside it: the previous one, kept for the archive

export interface Piece {
  slug: string;
  title: string;
  /* The title on a title-only card (Home), where no client line stands
     beside it and the title has to name the client itself. */
  cardTitle?: string;
  /* The title for the page's heading, with a soft hyphen (\u00ad) where a
     word too long for a phone may break. Only where one is. */
  heading?: string;
  client: string;
  years: string;
  label: string;
  /* Under the title on its tile. */
  line?: string;
  /* The short summary under the page's title, a paragraph or two, with
     `note` after it in small type. */
  opening: string[];
  note?: string;
  /* Where the live thing is, linked after the summary. */
  live?: { text: string; href: string };
  /* Wall image and first-screen image. A string is a file in public/. */
  cover: ImageMetadata | string;
  coverFocus?: 'end';   /* the tile keeps the image's right edge whole, not its middle */
  hero: ImageMetadata | string;
  alt: string;
  /* The facts of the PROJECT, not of the position it belongs to (that is
     src/data/positions.ts, and Home shows it).
       time  how long the project ran -- left out where that is not known
             yet, never filled with the position's dates
       role  the part played in it. Not shown in the facts: the label says
             it better ("as the only designer assigned to it full time").
             Kept for the assistant and for search engines. */
  facts: { category: string; platforms: string; role: string; time?: string };
  featured: boolean;
}

export const pieces: Piece[] = [
  {
    /* DRAFT (2026-12-17, WEB-17): facts to confirm are Checks on its page. */
    slug: 'justrelate-head-of-design',
    title: 'JustRelate',
    client: 'JustRelate',
    years: '2024 - present',
    label: 'I led Design as we built a platform from a group of separate products.',
    line: 'I led Design as we built a platform from a group of separate products.',
    opening: [
      'I led Design as we built a platform from a group of separate products, and helped the company go from a house of brands to a branded house.',
      'Six websites are now one, the products share one name, and designers who worked apart work as one team. I also led Coworker, the AI agent that works across the platform.',
    ],
    cover: justrelateCover,
    coverFocus: 'end',
    hero: justrelateCover,
    alt: 'JustRelate Home, with Coworker open beside it',
    facts: { category: 'B2B, SaaS, AI, Strategy, Design Leadership, Design Operations', platforms: 'Web', role: 'Head of Design', time: '2 years' },
    featured: true,
  },
  {
    slug: 'kaia-health-kinetic-design-system',
    title: 'Kinetic Design System',
    client: 'Kaia Health',
    years: '2021 - 2023',
    label: 'I built Kaia’s cross-platform design system, and it kept product teams shipping consistently even after two rounds of layoffs.',
    line: 'One design system for web and native mobile platforms.',
    opening: [
      'I started and led one design system for web, iOS, and Android. A year in, 20% of the components covered 80% of our needs.',
      'Then two rounds of layoffs took about half the company, and our teams still kept up with the same volume of work.',
    ],
    cover: kaiaCover,
    hero: kaiaHero,
    alt: 'Kinetic Design System',
    facts: { category: 'B2B SaaS (US), DiGA (Germany), Start-up, Design Systems, Design Operations, Product Design', platforms: 'Web, iOS, Android', role: 'Product Designer, Design System Manager, Design Operations Lead', time: '2 years' },
    featured: true,
  },
  {
    /* DRAFT (2026-12-02, WEB-20): facts marked [CHECK] on its page. */
    slug: 'kaia-health-activation',
    title: 'Onboarding and activation',
    cardTitle: 'Kaia Health onboarding',
    client: 'Kaia Health',
    years: '2024',
    label: 'I redesigned the journey from sign-up to first session in two markets, after a first attempt had lowered activation.',
    line: 'Revamped the journey from sign-up to first session.',
    opening: [
      'I redesigned the journey from sign-up to first session in two markets, after a first attempt had lowered activation by about a fifth.',
      'The second one raised it by 25%, and left us with one way in that worked in every market.',
    ],
    note: 'The figures in this case study are approximate.',
    cover: kaiaActivationHero,
    hero: kaiaActivationHero,
    alt: 'Five screens of the Kaia app onboarding: sign-in, an introduction, a question about pain, a summary of the program and basic information.',
    facts: { category: 'B2B SaaS (US), DiGA (Germany), Health tech, Growth, Product Design', platforms: 'iOS, Android, Web', role: 'Product Designer, Growth' },
    featured: true,
  },
  {
    slug: 'google-small-business-advisors',
    title: 'Small Business Advisors',
    cardTitle: 'Google Small Business Advisors',
    client: 'Globant + Google',
    years: '2020',
    label: 'Product design for Google My Business’s new advisory service, as the only designer assigned to it full time.',
    line: 'A new advisory service for Google My Business, as its only full-time designer.',
    opening: [
      'I was the only full-time designer on a new advisory service for Google My Business, which connects small businesses with experts across Google’s products.',
      'I took it from a high-level definition to an MVP and two iterations: a landing page, a booking tool, and the internal tools behind them.',
    ],
    cover: googleCover,
    hero: googleHero,
    alt: 'Small Business Advisors',
    facts: { category: 'B2B, Customer service, Internal tools', platforms: 'Web', role: 'Product Designer', time: '8 months' },
    featured: true,
  },
  {
    slug: 'openbank-design-system',
    title: 'Openbank Design System',
    client: 'Globant + Openbank',
    years: '2018 - 2019',
    label: 'I led the design and development of Openbank Guidelines, a React-based design system, from proof of concept to a system the bank bought.',
    line: 'A React design system, from proof of concept to one the bank bought.',
    opening: [
      'I led the design and development of Openbank Guidelines, a React design system, from a proof of concept to a system the bank bought.',
      'It helped Openbank grow into new markets, and its design team grow from a couple of designers to tens.',
    ],
    cover: openbankCover,
    hero: openbankHero,
    alt: 'Openbank Design System',
    facts: { category: 'B2E, Design systems, Internal tools', platforms: 'Web, iOS, Android', role: 'Product Designer', time: '1 year, 7 months' },
    featured: true,
  },
  {
    slug: 'this-site',
    title: 'This site',
    client: 'cristianserrano.ar',
    years: '2026',
    label: 'I designed this site as a small product: one token system behind every colour, type and space, and an assistant that answers from the site itself on a free AI model.',
    opening: [
      'My portfolio had grown the way most do: one stylesheet, values typed wherever they were needed, a page per project. I rebuilt it as a small product, the kind of system I\'d ask a team to build, and used it to work out how I want to design with an AI pair.',
      'It\'s also the piece you\'re looking at: everything below is running on this page.',
    ],
    cover: thisSiteHero,
    hero: thisSiteHero,
    alt: 'This site: the home page, with the assistant open beside it',
    facts: { category: 'Design systems, Front-end, AI', platforms: 'Web', role: 'Design and front-end, with Claude Code as pair', time: '2026' },
    featured: true,
  },
  {
    slug: 'einbuergerungstest',
    title: 'Einbürgerungstest simulator',
    heading: 'Einbürge\u00adrungs\u00adtest simulator',
    client: 'germancitizenship.cristianserrano.ar',
    years: '2026',
    label: 'I designed and built a practice app for the German citizenship test, with every question of the official catalogue and a tutor that explains the answers.',
    opening: [
      'I built this app to practise for the German citizenship test myself. It has every question of the official catalogue: 300 general ones, and 10 for each of the 16 states.',
      'It\'s free, works offline, and doesn\'t need an account.',
    ],
    live: { text: 'Open the app', href: 'https://germancitizenship.cristianserrano.ar/' },
    cover: testHero,
    hero: testHero,
    alt: 'The simulator on a phone: the start screen, a practice question, and a passed exam',
    facts: { category: 'B2C, Education, AI', platforms: 'Web', role: 'Design and front-end, with Claude Code as pair', time: '2026' },
    featured: true,
  },
  {
    slug: 'openbank-insurances',
    title: 'Insurances',
    client: 'Globant + Openbank',
    years: '2018',
    label: 'UX and visual design for the insurance products of Openbank, the digital bank of the Santander Group.',
    opening: [
      'I joined Globant to become part of a large-scale digital products design and development multidisciplinary team. I\'ve found myself working with Openbank, the 100% digital bank of the Santander Group. I was part of a group formed by hybrid (UX/UI) designers with focus on creating meaningful experiences on Insurance products, both for web and mobile platforms.',
    ],
    cover: insurancesHero,
    hero: insurancesHero,
    alt: 'Openbank Insurances',
    facts: { category: 'B2C, Banking.', platforms: 'Web, iOS, Android', role: 'UX/UI Designer', time: '5 months' },
    featured: false,
  },
  {
    slug: 'focusfreak-virtstart',
    title: 'Virtstart',
    client: 'FocusFreak',
    years: '2014 - 2015',
    label: 'Early product design for a virtual assistant platform, from the service’s conception to an MVP tested with real users.',
    opening: [
      'Virtstart is a virtual assistant platform by the startup FocusFreak. I have worked with the client since the service\'s conception. I was in charge of the usability, user flows, mockups and low, mid and high fidelity prototypes. I designed the landing page and the UI of the webapp.',
      'Eventually I ended up leading the rest of the project, supervising the webapp development, craft of an MVP and beta testing with real users.',
    ],
    cover: virtstartHero,
    hero: virtstartHero,
    alt: 'Virtstart',
    facts: { category: 'B2C, Productivity.', platforms: 'Web', role: 'Product Designer', time: '12 months' },
    featured: false,
  },
  /* The parts of the JustRelate case study in detail, each on a page of its own
     (src/pages/work/_justrelate/). DRAFTS, kept out of the build for now:
     Home shows the one JustRelate case study above (positions.ts), and
     these come later. Labels and categories are drafts; the cover is the
     parent's. */
  {
    slug: 'justrelate/platform-vision',
    title: 'Platform vision',
    client: 'JustRelate',
    years: 'Dec 2024 – present',
    label: 'I reframed a suite of independent products as one platform, with JustRelate Home at its centre.',
    opening: [],
    cover: justrelateHero,
    hero: justrelateHero,
    alt: 'Platform vision',
    facts: { category: 'B2B, SaaS, Product strategy', platforms: 'Web', role: 'Head of Design' },
    featured: false,
  },
  {
    slug: 'justrelate/jr-coworker',
    title: 'JR Coworker',
    client: 'JustRelate',
    years: 'Dec 2024 – present',
    label: 'I conceptualised JR Coworker, the AI layer on top of the JustRelate platform.',
    opening: [],
    cover: justrelateHero,
    hero: justrelateHero,
    alt: 'JR Coworker',
    facts: { category: 'B2B, SaaS, AI', platforms: 'Web', role: 'Head of Design' },
    featured: false,
  },
  {
    slug: 'justrelate/design-team-designops',
    title: 'Design team & DesignOps',
    client: 'JustRelate',
    years: 'Dec 2024 – present',
    label: 'I turned designers working in silos into one team, and built DesignOps from scratch.',
    opening: [],
    cover: justrelateHero,
    hero: justrelateHero,
    alt: 'Design team & DesignOps',
    facts: { category: 'Design Leadership, Design Operations', platforms: 'Web', role: 'Head of Design' },
    featured: false,
  },
  /* To be written. Its page only says so. */
  {
    slug: 'justrelate/brand-refresh',
    title: 'Brand refresh',
    client: 'JustRelate',
    years: 'Dec 2024 – present',
    label: '',
    opening: [],
    cover: justrelateHero,
    hero: justrelateHero,
    alt: 'Brand refresh',
    facts: { category: 'Branding', platforms: 'Web', role: 'Head of Design' },
    featured: false,
  },
];

export const featured = pieces.filter((p) => p.featured);

export function piece(slug: string): Piece {
  const p = pieces.find((x) => x.slug === slug);
  if (!p) throw new Error(`No piece "${slug}" in src/data/pieces.ts`);
  return p;
}

export const href = (p: Piece) => `/work/${p.slug}/`;

/* A label as someone else would say it: for the assistant, which speaks about
   Cristian, and for structured data. Only a leading "I " changes, so keep
   a label's first person to its first word. */
export const aboutCristian = (label: string) => label.replace(/^I /, 'Cristian ');
