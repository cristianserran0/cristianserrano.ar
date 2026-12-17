/* The CV as a PDF, for the "See CV as PDF" button on Home.
 *
 *   npm run cv          prints cv/cv.html to public/Cristian-Serrano-CV.pdf
 *   npm run check:cv    (in every build) fails if the CV's text on Home, or
 *                       cv/ itself, changed since the PDF was made
 *
 * It is made here and committed because it needs Chrome, which the deploy's
 * build does not have. cv.html is a shorter cut, so a change to the CV on
 * Home is carried over by hand: the check only says that one is due. It
 * compares the words, not the markup. cv/made-from.json keeps what the
 * last PDF was made from.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const PDF = 'public/Cristian-Serrano-CV.pdf', RECORD = 'cv/made-from.json', MAX_PAGES = 2;
const words = (file) => fs.readFileSync(file, 'utf8')
  .replace(/^---[\s\S]*?\n---/, '').replace(/<!--[\s\S]*?-->/g, '')
  .replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const hash = (text) => createHash('sha256').update(text).digest('hex').slice(0, 16);
const sources = () => ({
  ...Object.fromEntries(['src/components/CvExperience.astro', 'src/components/CvMore.astro'].map((f) => [f, hash(words(f))])),
  ...Object.fromEntries(['cv/cv.html', 'cv/cv.css'].map((f) => [f, hash(fs.readFileSync(f, 'utf8'))])),
});

if (process.argv.includes('--check')) {
  const made = fs.existsSync(RECORD) && fs.existsSync(PDF) ? JSON.parse(fs.readFileSync(RECORD, 'utf8')) : {};
  const changed = Object.entries(sources()).filter(([f, h]) => made[f] !== h).map(([f]) => f);
  if (changed.length) {
    console.error(`✗ the CV's PDF is out of date: ${changed.join(', ')} changed since it was made.\n  Carry the change over to cv/cv.html if it belongs there, then run: npm run cv`);
    process.exit(1);
  }
  console.log("✓ the CV's PDF is up to date");
  process.exit(0);
}

const CHROME = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].find(fs.existsSync);
if (!CHROME) { console.error('No Chrome/Chromium found.'); process.exit(1); }

/* whole years since June 2009, as on Home (src/pages/index.astro) */
const now = new Date();
const years = now.getFullYear() - 2009 - (now.getMonth() < 5 ? 1 : 0);
const page = path.resolve('cv/.print.html');   // beside cv.html, so its relative links hold
fs.writeFileSync(page, fs.readFileSync('cv/cv.html', 'utf8').replace(/<!--[\s\S]*?-->/g, '').replace('{years}', years));
try {
  execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--allow-file-access-from-files', '--no-pdf-header-footer',
    '--virtual-time-budget=3000', `--print-to-pdf=${path.resolve(PDF)}`, pathToFileURL(page).href], { stdio: 'ignore' });
} finally { fs.rmSync(page, { force: true }); }

const pages = (fs.readFileSync(PDF, 'latin1').match(/\/Type\s*\/Page\b/g) || []).length;
if (pages > MAX_PAGES) { console.error(`✗ ${pages} pages; it should be ${MAX_PAGES}. Shorten cv/cv.html.`); process.exit(1); }
fs.writeFileSync(RECORD, JSON.stringify(sources(), null, 2) + '\n');
console.log(`✓ ${PDF}: ${pages} pages, ${Math.round(fs.statSync(PDF).size / 1024)} KB`);
