/* What a page hands the assistant as data (the #assistant-data block, read by
   assistant-site.ts in the browser): where the visitor is, the case studies
   it can name, and the icons it draws. Made at build time, for Layout.astro
   and Agentic.astro. */
import { getImage } from 'astro:assets';
import { icons } from 'csds/icons/icons';
import { featured, href, aboutCristian } from './pieces';
import { specimens } from './assistant-specimens';

/* The icons the assistant's script draws itself (its options, the rating
   thumbs), handed over as data with the rest. */
const assistantIcons = Object.fromEntries(['user', 'arrow-right', 'layers-minimalistic', 'users-group-rounded', 'like', 'dislike', 'copy', 'check-circle', 'danger-circle'].map((n) => [n, icons[n]]));
/* Each case study's opening image, small, for the cards under an answer
   that links to it (the package assistant). 96px: a 48px thumbnail at 2x. */
const thumbs = Object.fromEntries(await Promise.all(featured.map(async (p) => [p.slug,
  typeof p.hero === 'string' ? p.hero : (await getImage({ src: p.hero, width: 96, height: 96, fit: 'cover', format: 'webp' })).src])));

export function assistantData(room: Record<string, unknown>, moreSpecimens: Record<string, unknown> = {}) {
  return {
    icons: assistantIcons,
    room,
    specimens: { ...specimens, ...moreSpecimens },   // written answers for testing the assistant (assistant-specimens.ts), and a page's own
    pieces: featured.map((p) => ({ slug: p.slug, title: p.title, client: p.client, years: p.years, label: aboutCristian(p.label), role: p.facts.role, category: p.facts.category, href: href(p), thumb: thumbs[p.slug] })),
  };
}
