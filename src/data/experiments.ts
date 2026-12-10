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
  // WEB-53: the texture of a table in an answer (styles: the end of src/assistant/assistant.css)
  { key: 'table-look', label: 'Table in an answer', options: [
    { value: 'framed', label: 'Framed' },
    { value: 'lines', label: 'Lines only' },
  ] },
  { key: 'table-hold', label: 'Table: first column', options: [
    { value: 'held', label: 'Held in place' },
    { value: 'free', label: 'Scrolls with the rest' },
  ] },
  { key: 'table-edge', label: 'Table: where columns are cut', options: [
    { value: 'shade', label: 'A shade' },
    { value: 'fade', label: 'Fades out' },
    { value: 'none', label: 'Nothing' },
  ] },
  { key: 'table-width', label: 'Table: on a wide panel', options: [
    { value: 'grow', label: 'Grows past the text' },
    { value: 'column', label: 'Stays in the text\'s column' },
  ] },
];
