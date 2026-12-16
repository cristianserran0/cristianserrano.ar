/* The positions on the home page's timeline: plain context for the pieces.
   One entry per EMPLOYER (Globant is one position, with its clients on
   the pieces), newest first. The detail lives in Home's "See more".

   `line` is one sentence of context. DRAFTS, adapted from the CV and the
   current home page -- rewrite them in your own words. `role` for Globant
   is a draft too: the title changed across its five projects. */
import type { ImageMetadata } from 'astro';
import { pieces, type Piece } from './pieces';
/* The employers' logos. The rule: a logo is the picture on the company's
   LinkedIn page -- a 200x200 square, which fills the tile on Home.
   LinkedIn refuses automated requests for its pages, so the picture's
   address is copied by hand (right-click the logo on the company page,
   "Copy image address") and fetched with:

     npm run logo -- kaia-health "https://media.licdn.com/…"

   which saves src/assets/logos/kaia-health.jpg; then import it here. */
import justrelateLogo from '../assets/logos/justrelate.jpg';
import kaiaLogo from '../assets/logos/kaia-health.jpg';
import globantLogo from '../assets/logos/globant.jpg';
/* a side project's own icon */
import einbuergerungstestIcon from '../assets/logos/einbuergerungstest.png';
import einbuergerungstestHero from '../assets/work/einbuergerungstest/hero.png';

export interface Position {
  employer: string;
  /* The employer's logo: an imported image or a file in public/. Until
     there is one, the timeline shows the employer's initial instead. */
  logo?: ImageMetadata | string;
  /* No employer: the site's own diamond stands in for a logo. */
  ownMark?: boolean;
  role: string;
  /* Years only: the timeline is context, and a short span always fits
     beside the role. The months are in Home's experience. */
  years: string;
  place: string;
  line: string;
  /* slugs from pieces.ts, in the order they appear under the position */
  pieces: string[];
  /* Its case studies exist but cannot be shown yet: Home says so in
     their place. */
  soon?: boolean;
}

export const positions: Position[] = [
  {
    employer: 'JustRelate Group',
    logo: justrelateLogo,
    role: 'Head of Design',
    years: '2024 – Present',
    place: 'Munich, Germany / Remote',
    line: 'Defining platform vision and building DesignOps from the ground up, for B2B software used by Marketing, Sales and Service teams.',
    /* Nothing is published until the agreement with JustRelate is signed.
       The case study ('justrelate-head-of-design') and the draft pages of
       its four parts (platform vision, JR Coworker, the team and
       DesignOps, the brand refresh) are kept out of the build: their
       files in src/pages/work/ start with an underscore. To publish,
       rename them back, list the slugs here and drop `soon`
       (src/data/pieces.ts has them). */
    pieces: [],
    soon: true,
  },
  {
    employer: 'Kaia Health',
    logo: kaiaLogo,
    role: 'Senior Product Designer, Design Systems Manager',
    years: '2021 – 2024',
    place: 'Munich, Germany / Remote',
    line: 'Kickstarted Kaia’s Kinetic Design System and led the team that built it, then moved to a Lead/DesignOps role in charge of tooling, processes, hiring and mentoring.',
    pieces: ['kaia-health-kinetic-design-system', 'kaia-health-activation'],
  },
  {
    employer: 'Globant',
    logo: globantLogo,
    role: 'Senior Product Designer',
    years: '2017 – 2021',
    place: 'La Plata and Buenos Aires, Argentina / Remote',
    line: 'Product design and design systems for Globant’s clients: Google, Disney and Openbank.',
    pieces: ['google-small-business-advisors', 'openbank-design-system'],
  },
  {
    employer: 'Self-employed',
    ownMark: true,
    role: 'UX/UI, Web, Graphic & Visual Designer',
    years: '2009 – 2017',
    place: 'La Plata, Argentina / Remote',
    line: 'Branding, web and product design for clients in Argentina, Australia, Europe, the US and India.',
    pieces: [],
  },
];

/* Side projects: what belongs to no position. On Home each is a card
   -- its tile, its name, what it is -- that opens a summary:

     tile     the project's own icon; for this site, the site's diamond,
              white on the accent (the diamond on white is Self-employed)
     title    the project's name
     what     what it is in a few words
     line     one sentence, in the summary
     image    a picture of it, for the summary, and `time`, the year it is
              from: for a project without a case study (with one, both
              come from there)
     pieces   its case study: the summary shows its image and facts and
              links to it; without one, the summary links to `href`,
              the live project

   `what` and `line` are DRAFTS -- rewrite them in your own words. */
export interface SideProject {
  title: string;
  what: string;
  line: string;
  logo?: ImageMetadata | string;
  inverseMark?: boolean;
  href?: string;
  image?: { src: ImageMetadata; alt: string };
  time?: string;
  pieces: string[];
}

export const sideProjects: SideProject[] = [
  {
    title: 'This site',
    what: 'cristianserrano.ar',
    line: 'I designed this site as a small product: one token system behind every colour, type and space, and an assistant that answers from the site itself on a free AI model.',
    inverseMark: true,
    pieces: ['this-site'],
  },
  {
    title: 'Einbürgerungstest simulator',
    what: 'Practice app for the German citizenship test',
    line: 'All 300 general and 160 state-specific questions from the official BAMF catalogue, usable offline.',
    logo: einbuergerungstestIcon,
    href: 'https://germancitizenship.cristianserrano.ar/',
    image: { src: einbuergerungstestHero, alt: 'The simulator’s start page in German: a menu to choose your state, and a card that starts a practice exam of 33 questions in 60 minutes.' },
    time: '2026',
    pieces: [],
  },
];

export const piecesOf = (slugs: string[]): Piece[] =>
  slugs.map((s) => {
    const p = pieces.find((x) => x.slug === s);
    if (!p) throw new Error(`No piece "${s}" in src/data/pieces.ts`);
    return p;
  });
