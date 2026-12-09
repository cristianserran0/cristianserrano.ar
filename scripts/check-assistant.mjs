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
