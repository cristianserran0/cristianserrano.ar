// The assistant's app (src/assistant/) knows nothing of the site it is on:
// it may import its own files and packages, nothing else. What is the
// site's reaches it through src/assistant/config.ts, filled in by
// src/data/assistant-site.ts. This fails the build on any import that
// leaves the folder, so the app stays something another site could use.
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve, dirname, sep } from 'node:path';

const root = resolve('src/assistant');
const files = readdirSync(root, { recursive: true }).filter((f) => /\.(ts|tsx|js|jsx)$/.test(f));
const breaks = [];
for (const file of files) {
  const text = readFileSync(join(root, file), 'utf8');
  for (const hit of text.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)['"]([^'"]+)['"]/g)) {
    const spec = hit[1];
    if (!/^[./]/.test(spec)) continue;   // a package
    const target = resolve(dirname(join(root, file)), spec);
    if (target !== root && !target.startsWith(root + sep)) breaks.push(`src/assistant/${file}: imports "${spec}"`);
  }
}
if (breaks.length) {
  console.error('\u2717 the assistant imports from the site:\n  ' + breaks.join('\n  '));
  process.exit(1);
}
console.log(`\u2713 the assistant imports nothing from the site (${files.length} files)`);

// ---- the tokens the assistant's styles read ----
// Its stylesheet (src/assistant/assistant.css) reads the site's
// tokens directly. This is the list a site owes it: every token it reads
// must be defined (the token check cannot see an undefined var()), and
// the list is split into the assistant's own (read by no other
// stylesheet) and the ones it shares with the site's system.
//   node scripts/check-assistant.mjs --tokens     prints the list
const read = (f) => readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const used = (text) => new Set([...text.matchAll(/var\(\s*(--[\w-]+)/g)].map((m) => m[1]));
const sheetsIn = (dir) => readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.css')).map((f) => join(dir, f));
const mine = join('src', 'assistant', 'assistant.css');
const tokens = sheetsIn(join('node_modules', 'csds', 'tokens'));
const css = [...sheetsIn(join('node_modules', 'csds')), ...sheetsIn(join('src', 'styles')), mine];
const defined = new Set(tokens.flatMap((f) => [...read(f).matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1])));
const reads = [...used(read(mine))].sort();
const elsewhere = new Set(css.filter((f) => f !== mine && !tokens.includes(f)).flatMap((f) => [...used(read(f))]));
const missing = reads.filter((t) => !defined.has(t));
if (missing.length) {
  console.error('\u2717 the assistant reads tokens that are not defined:\n  ' + missing.join('\n  '));
  process.exit(1);
}
const own = reads.filter((t) => !elsewhere.has(t)), shared = reads.filter((t) => elsewhere.has(t));
console.log(`\u2713 the assistant's styles read ${reads.length} tokens, all defined: ${shared.length} shared with the site, ${own.length} its own`);
if (process.argv.includes('--tokens')) {
  const family = (t) => t.slice(2).split('-')[0];
  for (const [name, list] of [['shared with the site', shared], ['its own', own]]) {
    console.log('\n' + name);
    const groups = {};
    for (const t of list) (groups[family(t)] ||= []).push(t);
    for (const k of Object.keys(groups).sort()) console.log('  ' + k.padEnd(11) + groups[k].join(' '));
  }
}
