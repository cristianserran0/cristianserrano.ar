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
  // The part pointed at while picking context (the target button). Cristian
  // asked for rounder corners and a faint blue over it, 2026-12-10.
  { key: 'pick', label: 'Picking: the part pointed at', options: [
    { value: 'line-tint', label: 'Line and tint' },
    { value: 'hairline', label: 'Hairline and tint' },
    { value: 'tint', label: 'Tint only' },
    { value: 'before', label: 'As before: square line' },
  ] },
];
