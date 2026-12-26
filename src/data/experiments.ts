/* Experiments: versions of something on trial, side by side, switched
   from the Experiments menu in the header (not shown on the live site).

   To run one, add it here and write its styles against the attribute:

     { key: 'shell', label: 'Page without the assistant', options: [
       { value: 'app', label: 'Always an app' },     // the first is what the site does now
       { value: 'a', label: 'Edge to edge' },
     ] }

     [experiment-shell="a"] .page { … }

   Choosing an option sets <html experiment-KEY="VALUE"> (nothing for
   the first option), kept for the visit; ?experiment=KEY:VALUE in an
   address does the same. When it is decided: make the winner the rule,
   delete the rest and the entry here. With an empty list the
   button is unavailable and its tooltip says nothing is running. */

export interface Experiment {
  key: string;
  label: string;
  options: { value: string; label: string }[];
}

export const experiments: Experiment[] = [
  /* WEB-103. Not two versions of something: a full list of chats to look at
     (many-chats.ts, put there by assistant-start.ts). */
  { key: 'chats', label: 'Chats', options: [
    { value: 'yours', label: 'Yours' },
    { value: 'many', label: '20 chats' },
  ] },
  /* WEB-104. The assistant has it; this site shows the way to it only while
     it is on (styles/tools/experiments.css). When it is decided for: put its
     line back into worker/knowledge.txt, under "More options". */
  { key: 'find', label: 'Find in chat', options: [
    { value: 'off', label: 'Off' },
    { value: 'on', label: 'On' },
  ] },
  /* WEB-17. The figures that have a dark drawing (PieceFigure.astro):
     JustRelate's. Seen in dark mode only. */
  { key: 'figures', label: 'Figures in dark mode', options: [
    { value: 'light', label: 'Light, as drawn' },
    { value: 'dark', label: 'Dark versions' },
  ] },
];
