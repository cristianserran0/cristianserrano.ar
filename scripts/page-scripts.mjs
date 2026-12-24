/* The pages' own scripts, made ready to be kept by the browser.
 *
 * In the source they are small files in public/js/ (the site's) and
 * csds/behaviour/ (the design system's, copied to dist/js/ by astro.config.mjs),
 * each named by a tag
 * (Layout.astro), and the dev server serves them as they are. Served that
 * way on the site, every page change asked the server about each of them
 * again: 15 requests before a page was whole. So after the build, in every
 * page:
 *   - the run of `defer` scripts in the head becomes one file, in the same
 *     order. Each keeps to itself: an error in one is reported and the next
 *     still runs, as when they were separate;
 *   - scripts in a row in the body become one file too (workspace.js, then
 *     the assistant's own part of the page), named after the last;
 *   - every other script gets a file of its own;
 *   - both are named by their content and live in /_astro/, which the
 *     browser keeps for good (public/_headers). A changed script is a new
 *     name, so nobody can run an old one;
 *   - appearance-init.js and site-init.js, which must run before anything
 *     is drawn, are written into the page: nothing to wait for. The
 *     Content-Security-Policy blocks inline scripts, so their hashes are
 *     added to dist/_headers, and only those exact texts are let through.
 * dist/js/ is then removed: nothing points at it.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { transformSync } from 'esbuild';

const DIST = 'dist', INLINE = ['appearance-init', 'site-init'];
const sha = (text, as) => createHash('sha256').update(text).digest(as);
const source = (name) => fs.readFileSync(path.join(DIST, 'js', name + '.js'), 'utf8');
const small = (code) => transformSync(code, { minify: true, target: 'es2020' }).code.trim();
const joined = (names) => small(names.map((n) => `try {\n${source(n)}\n} catch (e) { reportError(e); }`).join('\n'));
const fail = (why) => { console.error('✗ page scripts: ' + why); process.exit(1); };

const made = new Map();
function file(name, code) {
  if (!made.has(name + code)) {
    const url = `/_astro/${name}.${sha(code, 'hex').slice(0, 10)}.js`;
    fs.writeFileSync(path.join(DIST, url), code);
    made.set(name + code, url);
  }
  return made.get(name + code);
}

const inline = Object.fromEntries(INLINE.map((name) => [name, small(source(name))]));
for (const name of INLINE) if (inline[name].includes('</script')) fail(`${name}.js would close its own tag`);

const pages = fs.readdirSync(DIST, { recursive: true }).filter((f) => f.endsWith('.html')).map((f) => path.join(DIST, f));
for (const page of pages) {
  const before = fs.readFileSync(page, 'utf8');
  const names = [];
  const [head, ...rest] = before.split('</head>');
  let html = [head.replace(/<script defer src="\/js\/([\w-]+)\.js"><\/script>/g, (tag, name) => { names.push(name); return names.length === 1 ? '<!--site-scripts-->' : ''; }), ...rest].join('</head>')
    .replace(/<script src="\/js\/([\w-]+)\.js"><\/script>/g, (tag, name) => INLINE.includes(name) ? `<script>${inline[name]}</script>` : tag)
    .replace(/(?:<script src="\/js\/[\w-]+\.js"><\/script>\s*){2,}/g, (run) => {
      const scripts = [...run.matchAll(/\/js\/([\w-]+)\.js/g)].map((m) => m[1]);
      return `<script src="${file(scripts.at(-1), joined(scripts))}"></script>\n`;
    })
    .replace(/<script( defer)? src="\/js\/([\w-]+)\.js"><\/script>/g, (tag, defer = '', name) => `<script${defer} src="${file(name, small(source(name)))}"></script>`);
  if (names.length) {
    html = html.replace('<!--site-scripts-->', () => `<script defer src="${file('site', joined(names))}"></script>`);
  }
  if (html.includes('/js/')) fail(`${page} still points at /js/`);
  // the one script written into a page is the one the policy lets through
  for (const [, attrs, body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (!/\bsrc=|application\/(ld\+)?json/.test(attrs) && !INLINE.some((name) => body === inline[name])) fail(`${page} has an inline script the policy would block`);
  }
  if (html !== before) fs.writeFileSync(page, html);
}

const headers = path.join(DIST, '_headers'), policy = fs.readFileSync(headers, 'utf8');
if (policy.split("script-src 'self';").length !== 2) fail("public/_headers: expected script-src 'self'; once");
fs.writeFileSync(headers, policy.replace("script-src 'self';", `script-src 'self' ${INLINE.map((name) => `'sha256-${sha(inline[name], 'base64')}'`).join(' ')};`));
fs.rmSync(path.join(DIST, 'js'), { recursive: true });

console.log(`✓ page scripts: ${pages.length} pages, ${made.size} files (${[...made.values()].map((u) => `${path.basename(u)} ${(fs.statSync(DIST + u).size / 1024).toFixed(0)} KB`).join(', ')})`);
