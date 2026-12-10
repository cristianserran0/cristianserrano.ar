/* The assistant patterns specimens: written answers that exercise every
   pattern of the assistant's answers, for testing it without the model. The
   assistant plays one, streamed like the AI's, from the buttons on
   /assistant-patterns/ or when "assistant patterns: short" or "assistant patterns:
   full" is typed into it, on any page. The browser does it all
   (src/assistant/); the Worker is never called. Handed over in the
   #guide-data block (Layout.astro). */
export type Specimen = { question: string; read: { title: string; path: string }[]; answer: string; suggestions?: string[] };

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
    suggestions: ['What’s Cristian’s experience with AI?', 'What’s Cristian’s experience with design systems?', 'What’s Cristian’s experience leading teams?'],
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
  // a table with more columns than the answer's column has room for
  wide: {
    question: 'Which blocks can an answer hold, and how does each behave?',
    read: [{ title: 'Assistant patterns', path: '/assistant-patterns/' }],
    answer: [
      'Eight kinds of block, compared across six columns.',
      '',
      '| Block | Used for | Width | While streaming | Wraps | Example |',
      '|---|---|---|---|---|---|',
      '| Paragraph | Reading text | The text\'s column | Word by word | Yes | A two-sentence summary of a role |',
      '| Heading | Starting a new part | The text\'s column | Word by word | Yes | Who owns what |',
      '| List | Steps, or things without order | The text\'s column | Item by item | Yes | The four stages of an audit |',
      '| Quote | What a source said | The text\'s column | Word by word | Yes | A line from a case study |',
      '| Code | Anything to copy exactly | The text\'s column | Line by line | Yes | A token\'s name and value |',
      '| Table | Comparing along several dimensions | Past the text, up to the panel | Row by row | Per cell | This table |',
      '| Card | A case study to open | The text\'s column | After the answer | No | Kinetic Design System |',
      '| Follow-up | A next question | The text\'s column | After the answer | Yes | How was the system adopted? |',
      '',
      'Narrow the panel and the table scrolls sideways inside its frame; widen it and the table takes the room.',
    ].join('\n'),
  },
};
