/* Questions for Cristian that belong to no page: decisions waiting on him.
   They show in the Checks menu on the dev server (Layout.astro), answered
   like any review check (components/Check.astro). When one is answered
   and acted on, delete it here. Questions about a page's text are
   <Check>s in that page instead; the menu lists those too.

   Not for shipping or anything outward-facing: those are asked in the
   conversation. */
export interface Question { id: string; question: string; }

export const questions: Question[] = [
  { id: 'written-answers-label', question: 'The suggested questions now get answers written ahead, shown exactly like the AI’s (same “Read …” line, same pace, thumbs). Should a visitor be told an answer was written ahead, or is this fine as it is?' },
  { id: 'written-answers-followups', question: 'Under a written answer there are now two or three follow-up questions (each also written ahead, so free). The AI’s own answers have none. Keep the follow-ups?' },
  { id: 'written-answers-text', question: 'I wrote the 16 answers from the pages’ text (src/data/assistant-answers.js). Have you read them and are the facts and emphasis right? (Team of 15 at Openbank and 12 on Small Business Advisors are my counts of the lists on those pages.)' },
  { id: 'picker-limit-words', question: 'At five picked parts the target button now stops picking and its tooltip says “Up to 5 parts: remove one to pick another” (WEB-40). Are the place (the button’s tooltip) and the words right?' },
];
