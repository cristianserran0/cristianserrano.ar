/* Contrast gate for the token collections.
 *
 * Values are resolved by a real browser, not by parsing CSS here. Two earlier
 * hand-written parsers in this file produced FALSE PASSES -- one stopped at an
 * inner var() paren and silently skipped every dark-mode pair, the other stopped
 * matching the role block after a selector changed and passed on zero roles.
 * The tokens now use oklch() with calc() and var(), which no small parser should
 * be trusted with at all. So: render, read getComputedStyle, check the numbers.
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';

const CHROME = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].find(p => fs.existsSync(p));

if (!CHROME) {
  console.error('No Chrome/Chromium found; cannot resolve oklch() tokens.');
  console.error('Set CONTRAST_CHECK_OPTIONAL=1 to skip this gate deliberately.');
  process.exit(process.env.CONTRAST_CHECK_OPTIONAL ? 0 : 1);
}

const css = fs.readFileSync(path.resolve(import.meta.dirname, '../tokens/color.css'), 'utf8');
const modes = a => [...new Set([...css.matchAll(new RegExp(`\\[${a}="([^"]+)"\\]`, 'g'))].map(m => m[1]))];
const SCHEMES = ['light', 'dark'];
const TEMPS = modes('temperature');
const ACCENTS = modes('accent');
const FG = ['--text-strong', '--text-default', '--text-subtle', '--link', '--link-hover'];
// Shapes in the accent (underlines, dividers, focus rings, the guide's
// tile): WCAG 1.4.11 asks 3:1 for graphics, not 4.5:1. --text-on-accent on
// --bg-accent is the white sparkle on the tile.
const MARKS = [['--mark', '--bg-base'], ['--mark', '--bg-modal'], ['--mark', '--bg-dropdown'], ['--text-on-accent', '--bg-accent']];
// Every depth text sits on, plus the see-through fills over the panel (and
// over the overlay) they are drawn on: "a+b" paints b over a, as on screen.
const BG = ['--bg-base', '--bg-modal', '--bg-dropdown',
            '--bg-base+--fill-subtle', '--bg-base+--fill-strong', '--bg-dropdown+--fill-strong',
            // controls: a field or a track, a hovered and a pressed bare control, the four messages
            '--bg-base+--fill-input', '--bg-dropdown+--fill-input',
            '--bg-base+--state-hovered', '--bg-dropdown+--state-hovered',
            '--bg-base+--state-pressed', '--bg-dropdown+--state-pressed',
            // a menu item or a flat button under the pointer, and pressed
            '--bg-base+--state-hovered-tint', '--bg-dropdown+--state-hovered-tint', '--bg-base+--state-hovered-quiet',
            '--bg-base+--state-pressed-tint', '--bg-dropdown+--state-pressed-tint',
            '--bg-base+--fill-information', '--bg-dropdown+--fill-information',
            '--bg-base+--fill-success', '--bg-dropdown+--fill-success',
            '--bg-base+--fill-warning', '--bg-dropdown+--fill-warning',
            '--bg-base+--fill-danger', '--bg-dropdown+--fill-danger'];
// Where --text-subtle may not go (3.9 to 4.5:1): the strong fill, a
// pressed control, a warning in a drop-down. Nothing sets it there: what
// is pressed and holds subtle text takes the default meanwhile
// (.assistant-cards). Nor on a chosen row under the pointer in a drop-down.
const SUBTLE_NOT_ON = ['--bg-base+--fill-strong', '--bg-dropdown+--fill-strong',
                       '--bg-base+--state-pressed', '--bg-dropdown+--state-pressed', '--bg-dropdown+--fill-warning'];
// Text pairs that are not "every text role on every background": a
// button's label on its fill in each state, a tooltip, the danger colour
// as text, inline code (accent text on the subtle fill).
const TEXT = [
  ['--selection-text', '--selection-bg'],
  ['--text-on-action', '--bg-action'], ['--text-on-action', '--bg-action+--state-hovered'],
  ['--text-on-action', '--bg-action+--state-pressed'],
  // the primary's face deepens under a shade toward the bottom
  ['--text-on-action', '--bg-action+--volume-shade'], ['--text-on-action', '--bg-action+--volume-shade+--state-hovered'],
  ['--text-on-action', '--bg-action+--volume-shade+--state-pressed'],
  ['--text-on-tooltip', '--bg-tooltip'], ['--text-on-tooltip', '--bg-tooltip+--fill-key-on-tooltip'],   // and a shortcut's keys in it
  // the chosen menu item: its label on its tint, at rest and hovered
  ['--text-selected', '--bg-base+--fill-selected'], ['--text-selected', '--bg-dropdown+--fill-selected'],   // and a picked chip, in a dialog
  ['--text-selected', '--bg-base+--fill-selected+--state-hovered'],
  // a switch's thumb while off: ink on the input fill (a shape; passes as text too)
  ['--text-default', '--bg-base+--fill-input'],
  // what is typed in a field (and the assistant's input), and its placeholder
  ['--text-strong', '--bg-base+--fill-input'],
  // Inline code, on a panel. NOT on an overlay: there the accent text on
  // the input fill drops to 3.97:1 (dark, magenta), so code inside a
  // modal or a pop-up would need another colour first.
  ['--link', '--bg-base+--fill-input'],
  // a destructive menu item: at rest, under the pointer, and pressed, in a pop-up and on a panel
  ...['--bg-dropdown', '--bg-dropdown+--fill-danger', '--bg-dropdown+--state-pressed-danger', '--bg-base', '--bg-base+--fill-danger', '--bg-base+--state-pressed-danger'].map(b => ['--text-danger', b]),
  // the quietest text, where the other texts are not checked: on the canvas, on a chosen row
  ...['--bg-canvas', '--bg-base+--fill-selected', '--bg-dropdown+--fill-selected', '--bg-dropdown+--fill-subtle'].map(b => ['--text-subtle', b]),
];
// A message's icon on its tint: a graphic, 3:1. The danger colour is
// checked as a shape only: as TEXT it does not reach 4.5:1 on the dark
// overlay, which is why no rule uses it for text.
const ICONS = ['information', 'success', 'warning', 'danger'].flatMap(s =>
  ['--bg-base', '--bg-dropdown'].map(b => [`--status-${s}`, `${b}+--fill-${s}`]));

// A foreground can be see-through (dark-mode text is white at an alpha),
// so each one is measured as it shows: painted over its background.
const over = (f, b) => `${b}+${f}`;
const OVER = [...FG.flatMap(f => BG.map(b => over(f, b))), ...[...TEXT, ...MARKS, ...ICONS].map(([f, b]) => over(f, b))];

const page = `<!DOCTYPE html><html><head><style>${css}</style></head><body><pre id="o"></pre>
<script>
var cv=document.createElement('canvas'); cv.width=cv.height=1;
var cx=cv.getContext('2d',{willReadFrequently:true});
var S=${JSON.stringify(SCHEMES)},T=${JSON.stringify(TEMPS)},A=${JSON.stringify(ACCENTS)},
    R=${JSON.stringify([...new Set([...FG, ...BG, '--mark', '--text-on-accent', '--bg-accent', ...TEXT.flat(), ...ICONS.flat(), ...OVER])])}, out=[];
S.forEach(function(s){T.forEach(function(t){A.forEach(function(a){
  var d=document.createElement('div');
  d.setAttribute('scheme',s); d.setAttribute('temperature',t); d.setAttribute('accent',a);
  document.body.appendChild(d);
  var row={scheme:s,temp:t,accent:a,roles:{}};
  R.forEach(function(k){
    // Chrome returns oklch() verbatim for non-legacy colour functions, so
    // rasterise: paint the pixel and read it back. That yields true sRGB
    // including the browser's own gamut mapping -- the values a reader sees.
    // "a+b": paint a, then b over it (a translucent fill on its surface).
    cx.clearRect(0,0,1,1);
    var c=k.split('+').map(function(part){
      var i=document.createElement('i'); i.style.color='var('+part+')'; d.appendChild(i);
      var v=getComputedStyle(i).color;
      cx.fillStyle='#000'; cx.fillStyle=v; cx.fillRect(0,0,1,1);
      return v;
    }).join(' + ');
    var px=cx.getImageData(0,0,1,1).data;
    row.roles[k]=[px[0],px[1],px[2]];
    row.raw=row.raw||{}; row.raw[k]=c;
  });
  out.push(row);
});});});
document.getElementById('o').textContent=JSON.stringify(out);
</script></body></html>`;

const tmp = path.join(os.tmpdir(), `contrast-${process.pid}.html`);
fs.writeFileSync(tmp, page);
let dom;
try {
  dom = execFileSync(CHROME, ['--headless', '--disable-gpu', '--no-sandbox',
    '--virtual-time-budget=4000', '--dump-dom', 'file://' + tmp],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 });
} finally { fs.unlinkSync(tmp); }

const m = dom.match(/<pre id="o">([\s\S]*?)<\/pre>/);
if (!m) { console.error('Browser produced no output.'); process.exit(1); }
const rows = JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&')
                            .replace(/&lt;/g, '<').replace(/&gt;/g, '>'));

// Self-test: the run must actually cover what it claims. A vacuous pass is the
// failure mode this gate exists to prevent.
const want = SCHEMES.length * TEMPS.length * ACCENTS.length;
if (rows.length !== want) {
  console.error(`SELF-TEST FAILED: expected ${want} appearances, browser returned ${rows.length}`);
  process.exit(1);
}
const rgb = v => Array.isArray(v) && v.length === 3 && v.every(x => Number.isInteger(x) && x >= 0 && x <= 255) ? v : [];
const unresolved = [];
const ALL = [...new Set([...FG, ...BG, ...MARKS.flat(), ...TEXT.flat(), ...ICONS.flat(), ...OVER])];
for (const r of rows)
  for (const k of ALL)
    if (rgb(r.roles[k]).length !== 3)
      unresolved.push(`${r.scheme}/${r.temp}/${r.accent} ${k} = ${JSON.stringify(r.roles[k])} (raw ${r.raw?r.raw[k]:'?'})`);
if (unresolved.length) {
  console.error(`SELF-TEST FAILED: ${unresolved.length} role(s) did not resolve to a colour:`);
  unresolved.slice(0, 8).forEach(u => console.error('  ' + u));
  process.exit(1);
}
console.log(`✓ self-test: ${rows.length} appearances × ${ALL.length} roles all resolved by the browser`);

const lum = c => { const v = c.map(x => x / 255).map(x => x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

let n = 0; const fails = [];
for (const r of rows)
  for (const f of FG) for (const b of BG) {
    // Fills (hovers, chat bubbles, inputs, the chosen option, image
    // placeholders) never carry link TEXT. The one accent-coloured thing on
    // a fill is the pressed rating icon, a graphic: 3:1, met with room.
    // Nor does a hovered or pressed control: its label is ink, or white
    // on the accent (TEXT below). Inline code IS accent text on a fill;
    // that one pair is in TEXT.
    if (f === '--text-subtle' && SUBTLE_NOT_ON.includes(b)) continue;
    if (f.startsWith('--link') && (b.includes('--fill-') || b.includes('--state-'))) continue;
    const v = ratio(rgb(r.roles[over(f, b)]), rgb(r.roles[b])); n++;
    if (v < 4.5) fails.push(`  ${r.scheme}/${r.temp}/${r.accent}  ${f.slice(2)} on ${b.slice(2)}` +
                            `  rgb(${r.roles[over(f, b)]}) / rgb(${r.roles[b]})  ${v.toFixed(2)}:1`);
  }
// CONTRAST_WORST=--text-subtle prints that text's lowest ratio on each of its backgrounds, per scheme
const worst = {};
for (const r of rows)
  for (const [f, b] of TEXT) {
    const v = ratio(rgb(r.roles[over(f, b)]), rgb(r.roles[b])); n++;
    if (f === process.env.CONTRAST_WORST) { const k = `${r.scheme}  ${f.slice(2)} on ${b.slice(2)}`; if (!(v >= (worst[k] || {}).v)) worst[k] = { v, where: `${r.temp}/${r.accent}` }; }
    if (v < 4.5) fails.push(`  ${r.scheme}/${r.temp}/${r.accent}  ${f.slice(2)} on ${b.slice(2)}  ${v.toFixed(2)}:1`);
  }
for (const [k, e] of Object.entries(worst)) console.log(`  ${k}: lowest ${e.v.toFixed(2)}:1 (${e.where})`);
for (const r of rows)
  for (const [f, b] of [...MARKS, ...ICONS]) {
    const v = ratio(rgb(r.roles[over(f, b)]), rgb(r.roles[b])); n++;
    if (v < 3) fails.push(`  ${r.scheme}/${r.temp}/${r.accent}  ${f.slice(2)} on ${b.slice(2)}  ${v.toFixed(2)}:1 (shapes need 3:1)`);
  }
console.log(`${SCHEMES.length}×${TEMPS.length}×${ACCENTS.length} = ${rows.length} appearances, ${n} pairs (text 4.5:1, shapes 3:1)\n`);
if (process.env.CONTRAST_SUMMARY) {
  // one line per failing pair, with its worst ratio and how often it fails
  const by = {};
  for (const f of fails) { const [, where, pair, ratio] = f.match(/^\s+(\S+)\s+(.+? on \S+).*?([\d.]+):1/) || [];
    const e = by[pair] ||= { n: 0, worst: 99, where: '' }; e.n++; if (+ratio < e.worst) { e.worst = +ratio; e.where = where; } }
  for (const [pair, e] of Object.entries(by)) console.log(`  ${pair}: fails in ${e.n}/${rows.length}, worst ${e.worst}:1 (${e.where})`);
}
console.log(fails.length ? `FAILURES (${fails.length}):\n` + fails.slice(0, 20).join('\n') +
  (fails.length > 20 ? `\n  ... +${fails.length - 20} more` : '') : '✓ every pair passes');
process.exit(fails.length ? 1 : 0);
