/* The agent patterns specimens: written answers that exercise every
   pattern of the agent's answers. Played on /agent-patterns/ (in the
   browser, no model), and answered by the Worker when someone types
   "agent patterns: short" or "agent patterns: full" -- the real path,
   headers and streaming included, for debugging on a deploy. The Worker
   reads them from dist/guide/specimens.json (src/pages/guide). */
export type Specimen = { question: string; read: { title: string; path: string }[]; answer: string };

export const specimens: Record<string, Specimen> = {
  short: {
    question: 'What is Cristian doing now?',
    read: [{ title: 'Home', path: '/' }],
    answer: 'He is **Head of Design at JustRelate**, in Munich, and is looking for his next role. Before that he led the design system at Kaia Health; the [Kinetic Design System](/work/kaia-health-kinetic-design-system/) case study tells that part.',
  },
  full: {
    question: 'How does Cristian build a design system, from the first audit to handoff?',
    read: [
      { title: 'Home', path: '/' },
      { title: 'Kinetic Design System', path: '/work/kaia-health-kinetic-design-system/' },
      { title: 'This site', path: '/work/this-site/' },
    ],
    answer: [
      'He starts with an **audit** of what is already shipped, then builds the system in layers, each one usable before the next exists.',
      '',
      '## The layers',
      '',
      '1. **Foundations:** colour, type and spacing as tokens, with contrast checked in every theme.',
      '2. **Components:** built from the tokens only, each with its states.',
      '3. **Patterns:** how components combine for a task, with examples.',
      '',
      'At Kaia Health this became the [Kinetic Design System](/work/kaia-health-kinetic-design-system/), and [this site](/work/this-site/) is built the same way.',
      '',
      '### A token, in code',
      '',
      'A component never names a colour; it names a role, like `--text-selected`:',
      '',
      '```css',
      '.button {',
      '  background: var(--fill-selected);',
      '  color: var(--text-selected);',
      '}',
      '```',
      '',
      '> A design system is a product too: other teams build with it, so it needs a roadmap and users of its own.',
      '',
      '## Who owns what',
      '',
      '| Layer | Usually owned by | Changes |',
      '|---|---|---|',
      '| Tokens | Design systems team | Rarely |',
      '| Components | Design and engineering | Each release |',
      '| Patterns | Product teams | Often |',
      '',
      '---',
      '',
      'Ask about any layer for the details, or open one of the case studies below.',
    ].join('\n'),
  },
};
