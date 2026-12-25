/* The assistant's fit check (worker/skills/check-fit), on job descriptions
   whose gaps and strengths are known. Both mistakes count: a gap met with
   something the site does not say, and a strength it has and did not find.

     node scripts/check-fit.mjs https://alpha-….workers.dev            all of them
     node scripts/check-fit.mjs https://alpha-….workers.dev lead       one

   By hand, after a change of the skill, the model, or its prompt. EACH IS A
   QUESTION TO THE REAL MODEL, out of the day's free allowance, which the
   previews share with the live site.

   It reads the site's text from dist/ (npm run build first), and checks that
   the answer opens with a verdict, that every requirement met has a source
   that is a page of the site, that every number and quotation is on the site,
   and that the known gaps are not met. Whether a sentence really answers its
   requirement is for a person: the answers are printed. */
import { readFileSync } from 'node:fs';

// known: named as a known gap. gaps: never met. has: each has to be met. not: never in the answer at all
// (what the company says of itself). No real ad, and no company's name.
const ROLES = {
  // the one that failed on 2026-12-24: "AI products at Google"
  ai: { gaps: /healthcare regulation|MDR|After Effects/i, has: [/8\+? years|years/i, /AI|assistant|agent/i, /design system/i, /English/i], text: `Check how Cristian fits this role:

Senior Product Designer, AI
We are looking for a senior designer to shape our AI products.
Requirements:
- 8+ years of experience in product design
- Experience with AI products, ideally assistants or agents
- Experience leading a design system
- Worked with regulated healthcare software (MDR, ISO 13485)
- Excellent motion design in After Effects
- Fluent English, German is a plus` },
  lead: { known: /50/, gaps: /budget|P&L|50|automotive/i, has: [/years/i, /CEO|built|led/i, /hir|mentor/i, /German/i], text: `Director of Design (Automotive)
About the role: we're looking for a Director of Design to join our Munich office.
Responsibilities: lead a team of 50 designers in four countries; own the design budget and P&L; report to the CEO.
Requirements: 10+ years of experience; you built and led a design team; automotive HMI experience; hired and mentored designers.
Nice to have: German at B1 or above. Benefits: a company car.` },
  brand: { gaps: /illustration|3D|Cinema|print|packaging/i, text: `Does he fit this role? Brand designer: illustration, packaging and print production, 3D in Cinema 4D, and running photo shoots.` },
  short: { gaps: null, has: [/design system/i], text: 'Would Cristian be a good fit for a design systems lead position?' },
  // an ad with headings of its own, and work the case studies barely tell (2026-12-25)
  own: { known: /Japanese/, gaps: /Japanese/i, has: [/design system/i, /brand/i, /workshop/i, /prototyp/i], text: `Principal Product Designer, Design Systems
THE ROLE & THE TEAM
As a designer in this team you shape the design system that designers and engineers use every day.
WHAT WE'D LOVE YOU TO DO (AND LOVE DOING)
- Evolve the design system with engineering
- Apply our brand guidelines across products
- Facilitate workshops with stakeholders
- Prototype new ideas for the customer experience
WE'D LOVE TO MEET YOU IF
- You have experience with user research
- You speak fluent Japanese
OUR OFFER
Hybrid working and an employee discount.` },
  // what he told the assistant that no page says, and what is close at most (2026-12-25)
  ish: { known: /XR/, gaps: /React|analytics|motion|commerce|XR/i, has: [/usability/i, /accessib|WCAG/i, /performance reviews/i, /equivalent|degree/i, /marketplace/i, /design operations|DesignOps/i], text: `Lead Product Designer
Requirements:
- Experience running usability tests
- Accessibility (WCAG)
- Performance reviews and career levels for designers
- You write React
- Product analytics
- Motion design
- E-commerce experience
- Design degree or equivalent working experience
- Marketplace experience
- Design operations
- XR interaction design` },
  // the one Cristian found on 2026-12-25: the B2C work and the results missed
  consumer: { known: /French/, gaps: /marketplace operations|French/i, not: /100|community|million/i, has: [/years/i, /consumer|B2C/i, /impact|outcome/i, /cross.functional/i, /design system/i, /A\/B|experiment/i, /AI/], text: `Head of Product Design, Customer Experience
About us
We are a fashion platform with 50 million customers in 25 markets. Product design is a community of over 100 designers and researchers.
Your role
- Lead and grow a team of product designers, and be an empathetic leader
- Own the customer experience of a consumer (B2C) product end to end
- Partner cross-functionally with product, engineering, and business
- Work closely with frontend engineers on the design system
What you bring
- 10+ years of experience in product design
- A track record of measurable impact on business outcomes
- Experience with A/B testing and experimentation
- You use AI tools in your own design work
- Fluent French
- Experience in marketplace operations` },
};

const base = (process.argv[2] || '').replace(/\/$/, '');
if (!base) { console.error('usage: node scripts/check-fit.mjs <address> [' + Object.keys(ROLES).join('|') + ']'); process.exit(2); }
const only = process.argv[3];
const pages = JSON.parse(readFileSync('dist/site/pages.json', 'utf8'));
const summary = readFileSync('public/llms.txt', 'utf8');
const squash = (t) => t.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const TEXT = squash(Object.values(pages).flatMap((p) => p.sections.map((s) => s.text)).join('\n') + '\n' + summary);

let bad = 0;
for (const [name, role] of Object.entries(ROLES)) {
  if (only && only !== name) continue;
  const res = await fetch(base + '/api/ask', {
    method: 'POST', headers: { 'content-type': 'application/json', origin: base },
    body: JSON.stringify({ messages: [{ role: 'user', content: role.text }], page: { path: '/', heading: 'intro' }, track: false }),
  });
  console.log(`\n=== ${name}: ${res.status}`);
  if (!res.ok) { console.log(await res.text()); bad++; continue; }
  const text = (await res.text()).split('\n').filter((l) => l.startsWith('data: {')).map((l) => { const j = JSON.parse(l.slice(6)); return j.response ?? ''; }).join('');
  console.log(text + '\n');
  const fail = (why) => { console.log('FAIL ' + why); bad++; };
  if (!/^\*\*[^*]*fit/.test(text)) fail('no verdict on top');
  const items = text.split('\n').filter((l) => l.startsWith('- **'));
  for (const item of items) {
    const name = /^- \*\*(.+?)\*\*/.exec(item)[1], said = item.slice(item.indexOf('**:') + 3);
    const from = /\[\^[^\]]+\]\(([^)#]+)[^)]*\)\s*$/.exec(said);
    if (!from) fail('no source: ' + name);
    else if (!pages[from[1]] && from[1] !== '/llms.txt') fail('not a page: ' + from[1]);
    for (const q of said.matchAll(/“([^”]+)”/g)) if (!TEXT.includes(squash(q[1]))) fail('not on the site: ' + q[1]);
    for (const n of said.replace(/\]\([^)]*\)/g, ']').match(/\d[\d.,]*\d|\d/g) || []) if (!TEXT.includes(squash(n))) fail('a number that is not on the site: ' + n);
    if (role.not && role.not.test(name)) fail('not something it asks for: ' + name);
    if (role.gaps && role.gaps.test(name) && !/^ Not quite/.test(said)) fail('a known gap, met: ' + item);
  }
  const met = items.filter((i) => !/\*\*: Not quite/.test(i)).map((i) => /^- \*\*(.+?)\*\*/.exec(i)[1]);
  for (const h of role.has || []) if (!met.some((n) => h.test(n))) fail('a strength, missed: ' + h);
  if (role.known && !role.known.test(/Known gaps:\*\* (.*)/.exec(text)?.[1] || '')) fail('a known gap, not named as one: ' + role.known);
  if (role.not && role.not.test(/Worth double-checking with him:\*\* (.*)/.exec(text)?.[1] || '')) fail('not something it asks for, listed as a gap');
}
console.log(bad ? `\n${bad} failed` : '\n✓ every answer has a source, no known gap was met, and no strength was missed');
process.exit(bad ? 1 : 0);
