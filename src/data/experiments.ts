/* Experiments: versions of something on trial, side by side, switched
   from the Experiments menu in the header (not shown on the live site).

   To run one, add it here and write its styles against the attribute:

     { key: 'shell', label: 'Page without the assistant', options: [
       { value: 'panel', label: 'Always a panel' },     // the first is what the site does now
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
  // The blank assistant's options: a topic's name, or a question. Styles
  // at the end of src/assistant/assistant.css; the wordings are `short` in
  // src/data/assistant-site.ts. All three send the same question.
  { key: 'starters', label: 'Assistant: first options', options: [
    { value: 'topics', label: 'Topics' },
    { value: 'question', label: 'The question each one asks' },
    { value: 'short', label: 'Short questions' },
  ] },
  // One weight for all text, headings apart. Token overrides at the end
  // of ds/tokens/type.css; the headings' rule at the end of
  // src/styles/tools/experiments.css.
  { key: 'weights', label: 'Text weight', options: [
    { value: 'optical', label: 'By size and role (295 to 700)' },
    { value: '450', label: '450, headings semibold' },
  ] },
];
