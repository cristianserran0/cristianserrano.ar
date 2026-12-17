/* The image a case study opens with. Made in one place because two pages
   name it: the case study shows it, and a tile on Home fetches it ahead
   (WorkTiles.astro), which only helps if both ask for the same file. At
   most twice the width it is shown at (--piece-max, 1120px). */
import { getImage } from 'astro:assets';
import type { Piece } from './pieces';

export const heroOf = async (p: Piece) =>
  typeof p.hero === 'string' ? { src: p.hero, attributes: {} } : getImage({ src: p.hero, width: Math.min(p.hero.width, 2240), format: 'webp' });
