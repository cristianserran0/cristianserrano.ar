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
  { id: 'selection-pink', question: 'Selected text is pink again (WEB-15): #fbd2e1 in light, #65083a in dark, on every accent, and the selected text itself takes one colour (ink in light, white in dark). Is “pink on every accent” right, and is one text colour for the selection fine?' },
  { id: 'case-study-counts', question: 'This site’s case study states the gate’s exact totals (now 202 colour roles, 5,328 pairs), in the text and drawn into two figures. They change whenever a colour role is added: twice this week. Keep exact numbers (and redraw each time), or say something that doesn’t drift, like “over 5,000 pairs”?' },
  { id: 'case-study-figures', question: 'I couldn’t find the source files of the This site figures, so I replaced only the digits inside four images (contrast and assistant, desktop and phone). Do they look right to you, or do you want to re-export them?' },
];
