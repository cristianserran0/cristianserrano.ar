/* Questions for Cristian that belong to no page: decisions waiting on him.
   They show in the Checks menu on the dev server (Layout.astro), answered
   like any review check (components/Check.astro). When one is answered
   and acted on, delete it here. Questions about a page's text are
   <Check>s in that page instead; the menu lists those too.

   Not for shipping or anything outward-facing: those are asked in the
   conversation. */
export interface Question { id: string; question: string; }

export const questions: Question[] = [
  { id: 'written-answers-text', question: 'The 16 written answers can each be played on /assistant-patterns/ (under “Written answers”). Are the facts and emphasis right? (Team of 15 at Openbank and 12 on Small Business Advisors are my counts of the lists on those pages.)' },
  { id: 'case-study-figures', question: 'I couldn’t find the source files of the This site figures, so I replaced only the numbers inside four images (contrast and assistant, desktop and phone). Do they look right to you, or do you want to re-export them?' },
  { id: 'controls-knowledge', question: 'The assistant can now explain a control that was pointed at. I wrote what each live control does in worker/knowledge.txt (“This site: its controls”): 16 lines, public through the assistant. Are they right, and is anything there that should not be said?' },
];
