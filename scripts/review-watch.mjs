/* Waits for the next answer to a review check (components/Check.astro),
   prints every answer that arrived, and exits. For Claude to run in the
   background: its exit is the signal that there is something to act on.

     npm run review:watch            wait for the next answer
     npm run review:watch -- --all   print all answers so far and exit */
import fs from 'node:fs';
import path from 'node:path';

const file = path.resolve('review/answers.jsonl');
const size = () => (fs.existsSync(file) ? fs.statSync(file).size : 0);
// sizes are in bytes, so slice the bytes: an answer with an accent or a dash
// would otherwise shift the cut into the previous line
const print = (from) => process.stdout.write(fs.readFileSync(file).subarray(from).toString('utf8'));

if (process.argv.includes('--all')) { if (size()) print(0); process.exit(0); }
const start = size();
const timer = setInterval(() => {
  if (size() > start) {
    clearInterval(timer);
    setTimeout(() => { print(start); process.exit(0); }, 1500);   // let a burst of answers land together
  }
}, 1000);
