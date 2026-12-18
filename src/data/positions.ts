/* The side projects: what belongs to no position. The employers and their
   case studies are written in src/components/CvExperience.astro and
   src/data/pieces.ts. */
import type { ImageMetadata } from 'astro';
import { pieces, type Piece } from './pieces';
/* A logo is the picture on the company's LinkedIn page -- a 200x200 square.
   LinkedIn refuses automated requests, so the picture's address is copied
   by hand (right-click the logo, "Copy image address") and fetched with:

     npm run logo -- kaia-health "https://media.licdn.com/…"

   which saves src/assets/logos/kaia-health.jpg. A side project's own icon
   is imported here. */
import einbuergerungstestIcon from '../assets/logos/einbuergerungstest.png';


/* Side projects: what belongs to no position. Each is a card, its tile,
   its name, what it is, that goes to its case study:

     tile     the project's own icon; for this site, the site's diamond,
              white on the accent (the diamond on white is Self-employed)
     what     what it is in a few words
     piece    the slug of its case study (pieces.ts)

   `what` is a DRAFT -- rewrite it in your own words. */
export interface SideProject {
  title: string;
  what: string;
  logo?: ImageMetadata | string;
  inverseMark?: boolean;
  piece: string;
}

export const sideProjects: SideProject[] = [
  {
    title: 'This site',
    what: 'cristianserrano.ar',
    inverseMark: true,
    piece: 'this-site',
  },
  {
    title: 'Einbürgerungstest simulator',
    what: 'Practice app for the German citizenship test',
    logo: einbuergerungstestIcon,
    piece: 'einbuergerungstest',
  },
];

export const piecesOf = (slugs: string[]): Piece[] =>
  slugs.map((s) => {
    const p = pieces.find((x) => x.slug === s);
    if (!p) throw new Error(`No piece "${s}" in src/data/pieces.ts`);
    return p;
  });
