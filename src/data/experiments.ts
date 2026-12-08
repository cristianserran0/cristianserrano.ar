/* Experiments: versions of something on trial, side by side, switched
   from the Experiments menu in the header (not shown on the live site).

   To run one, add it here and write its styles against the attribute:

     { key: 'shell', label: 'Page without the agent', options: [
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
  // The small label over or beside something: a fact's name, the client and years on a card (tokens/type.css, "EXPERIMENT").
  { key: 'labels', label: 'Small labels', options: [
    { value: 'caps', label: 'Bold capitals, 13px' },
    { value: '13-medium', label: 'Medium, 13px, no capitals' },
    { value: '14-regular', label: 'Regular, 14px, no capitals' },
  ] },
  // How a modal is closed: a button beside its main action, or a header with a close button at the top right (components/modal.css, "EXPERIMENT").
  { key: 'modal', label: 'Closing a modal', options: [
    { value: 'action', label: 'Button beside the main action' },
    { value: 'header', label: 'Header with a close button' },
  ] },
  // The agent when it is wide (640px and up) and nothing has been asked: the input in the middle, like a full-page assistant (components/assistant.css, "EXPERIMENT").
  { key: 'agent-wide', label: 'Wide agent, before the first question', options: [
    { value: 'base', label: 'As in the narrow panel' },
    { value: 'cards', label: 'Input in the middle, cards under it' },
    { value: 'list', label: 'Input in the middle, a list under it' },
    { value: 'full', label: 'Cards, and snaps to full width' },
  ] },
  // The agent's fine print under its input: 13px, or 12px (tokens/type.css, "EXPERIMENT").
  { key: 'fine-print', label: 'Agent fine print', options: [
    { value: '13', label: '13px' },
    { value: '12', label: '12px' },
  ] },
  // The agent's input: flat on the panel, or carved into it with an inner shadow (components/assistant.css, "EXPERIMENT").
  { key: 'composer', label: 'Agent input', options: [
    { value: 'flat', label: 'Flat' },
    { value: 'soft', label: 'Carved, soft' },
    { value: 'deep', label: 'Carved, deeper' },
  ] },
];
