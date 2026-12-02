/* Questions for Cristian that belong to no page: decisions waiting on him.
   They show in the Checks menu on the dev server (Layout.astro), answered
   like any review check (components/Check.astro). When one is answered
   and acted on, delete it here. Questions about a page's text are
   <Check>s in that page instead; the menu lists those too.

   Not for shipping or anything outward-facing: those are asked in the
   conversation. */
export interface Question { id: string; question: string; }

export const questions: Question[] = [
];
