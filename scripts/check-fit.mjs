/* The assistant's fit check (worker/skills/check-fit), on job descriptions
   with gaps that are known: no requirement may be met with something the
   site does not say.

     node scripts/check-fit.mjs https://alpha-….workers.dev            all four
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

const ROLES = {
  // the one that failed on 2026-12-24: "AI products at Google"
  ai: { gaps: /healthcare regulation|MDR|motion/i, text: `Check how Cristian fits this role:

Senior Product Designer, AI
We are looking for a senior designer to shape our AI products.
Requirements:
- 8+ years of experience in product design
- Experience with AI products, ideally assistants or agents
- Experience leading a design system
- Worked with regulated healthcare software (MDR, ISO 13485)
- Excellent motion design in After Effects
- Fluent English, German is a plus` },
  lead: { gaps: /budget|P&L|50|automotive/i, text: `Director of Design (Automotive)
About the role: we're looking for a Director of Design to join our Munich office.
Responsibilities: lead a team of 50 designers in four countries; own the design budget and P&L; report to the CEO.
Requirements: 10+ years of experience; you built and led a design team; automotive HMI experience; hired and mentored designers.
Nice to have: German at B1 or above. Benefits: a company car.` },
  brand: { gaps: /illustration|3D|Cinema|print|packaging/i, text: `Does he fit this role? Brand designer: illustration, packaging and print production, 3D in Cinema 4D, and running photo shoots.` },
  short: { gaps: null, text: 'Would Cristian be a good fit for a design systems lead position?' },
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
    for (const n of said.replace(/\([^)]*\)\s*$/, '').match(/\d[\d.,]*\d|\d/g) || []) if (!TEXT.includes(squash(n))) fail('a number that is not on the site: ' + n);
    if (role.gaps && role.gaps.test(name) && !/^ Not quite/.test(said)) fail('a known gap, met: ' + item);
  }
}
console.log(bad ? `\n${bad} failed` : '\n✓ every answer has a source, and no known gap was met');
process.exit(bad ? 1 : 0);
