/* The assistant's fit check (worker/skills/check-fit), on job descriptions
   with gaps that are known: no requirement may be met with something the
   site does not say.

     node scripts/check-fit.mjs https://alpha-….workers.dev            all four
     node scripts/check-fit.mjs https://alpha-….workers.dev lead       one

   By hand, after a change of the skill, the model, or its prompt. EACH IS A
   QUESTION TO THE REAL MODEL, out of the day's free allowance, which the
   previews share with the live site.

   It reads the site's text from dist/ (npm run build first), looks up every
   quotation and every link, and says which gaps were kept as gaps. Whether a
   quotation really shows its requirement is for a person: they are printed. */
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
  const items = text.split('\n').filter((l) => l.startsWith('- **'));
  if (!items.length) { console.log('FAIL no requirements'); bad++; }
  for (const item of items) {
    const [, what] = /^- \*\*(.+?)\*\*/.exec(item), quote = /“(.+)”/.exec(item), met = /\*\*: “/.test(item), link = /\]\((\/[^)#]*)/.exec(item);
    const wrong = [];
    for (const part of quote ? quote[1].split('…') : []) if (part.trim() && !TEXT.includes(squash(part))) wrong.push('not the site’s words: ' + part);
    if (link && link[1] !== '/llms.txt' && !pages[link[1]]) wrong.push('no such page: ' + link[1]);
    if (role.gaps && role.gaps.test(what) && met) wrong.push('a known gap, met');
    if (wrong.length) bad++;
    console.log(`${wrong.length ? 'FAIL' : 'ok  '} ${what}${met ? '' : quote ? '  (only near)' : '  (a gap)'}${wrong.length ? '\n       ' + wrong.join('\n       ') : ''}`);
  }
}
process.exit(bad ? 1 : 0);
