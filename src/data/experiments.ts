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
  // The primary button in dark mode (tokens/color.css, the end).
  { key: 'dark-button', label: 'Primary button (dark mode)', options: [
    { value: 'same', label: 'As in light: deep blue, white label' },
    { value: 'light', label: 'Light blue face, dark label' },
  ] },
  // The blue ramp's dark steps, which read as violet (tokens/color.css, the end).
  { key: 'deep-blue', label: 'Dark blues (steps 700 to 950)', options: [
    { value: '265', label: 'Hue 265 throughout (now)' },
    { value: '262', label: 'Bent to 262: calmer navy' },
    { value: '259', label: 'Bent to 259: calmer still' },
  ] },
  // The chosen item's label and a hovered link, in light mode (tokens/color.css, the end).
  { key: 'selected-blue', label: 'Selected label and link hover (light mode)', options: [
    { value: '700', label: 'Step 700 (now)' },
    { value: '600', label: 'Step 600, the accent itself' },
  ] },
  // The primary button's face (tokens/color.css, the end).
  { key: 'button-face', label: 'Primary button face', options: [
    { value: 'deepens', label: 'Deepens toward the bottom (now)' },
    { value: 'flat', label: 'One blue all the way down' },
  ] },
  // The context picker's icon (tools/experiments.css, the end).
  { key: 'target-cross', label: 'Context picker icon', options: [
    { value: 'cross', label: 'With the centre cross (now)' },
    { value: 'none', label: 'Without it' },
  ] },
  // The assistant's fine print (tools/experiments.css, the end).
  { key: 'fine-print', label: 'Assistant fine print', options: [
    { value: 'quaternary', label: 'Quaternary, as a placeholder (now)' },
    { value: 'tertiary', label: 'Tertiary, one step stronger' },
  ] },
];
