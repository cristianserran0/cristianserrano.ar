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
  /* WEB-17. From a tile on Home to a case study: a tile with one line that
     opens the case study directly, and an opening that puts the details
     first and the image last. The three "details" options share all of that
     and differ only in the facts' labels and text colours. Its content is the fields marked ON TRIAL in
     pieces.ts, its markup what carries data-trial, its styles the end of
     styles/tools/experiments.css. */
  { key: 'opening', label: 'Home to a case study', options: [
    { value: 'image', label: 'A card, then the image first' },
    { value: 'details', label: 'Details first: capital labels, all quiet' },
    { value: 'details-values', label: 'Details first: capital labels, values stand out' },
    { value: 'details-labels', label: 'Details first: plain labels stand out' },
  ] },
  /* WEB-17. The figures that have a dark drawing (PieceFigure.astro):
     JustRelate's. Seen in dark mode only. */
  { key: 'figures', label: 'Figures in dark mode', options: [
    { value: 'light', label: 'Light, as drawn' },
    { value: 'dark', label: 'Dark versions' },
  ] },
];
