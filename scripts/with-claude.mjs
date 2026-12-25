/* The site and its assistant on this machine, answered by Claude instead of
   Workers AI: for trying conversations without spending the day's allowance.

     npm run dev:claude          then open http://localhost:8787

   Each question runs the `claude` command once, signed in as whoever uses
   this machine, and counts towards their plan's limits. It is for that person's own
   testing: a login like this may not answer for a site other people use, so
   nothing here is part of a deploy.

   Claude gets what the live model gets: no tools, no skills, no settings, no
   CLAUDE.md, no memory, and an empty folder to run in. (The command itself
   adds the date and the account's email address, which can't be left out.) It listens
   on this machine only, to callers that have the key made at each start.

   Held to what the live model can do, as far as that goes: a small, older
   model (Haiku 4.5: the newer ones think before they answer, and that can't be
   turned off), no thinking, and the live model's length, cut where it would
   be. It is still another model, with mistakes of its own: for how good an
   answer is, ask the real one, on a preview, a few questions at a time. */
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const MODEL = 'claude-haiku-4-5';
const LETTERS = 4;   // in a token, roughly: the live model's max_tokens, as text
const KEY = randomUUID(), LONGEST = 120_000;
const empty = mkdtempSync(join(tmpdir(), 'with-claude-'));
const running = new Set();

// The plan's login, never a key that is billed; and not as a part of a
// Claude Code session, when this was started from one.
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(ANTHROPIC_|CLAUDE)/.test(k)));
env.MAX_THINKING_TOKENS = '0';

/* The messages as one: the command takes a question, not a chat. Images in the
   shape the vision model gets go on as Claude's. */
function question(messages) {
  const blocks = (c) => (typeof c === 'string' ? [{ type: 'text', text: c }] : c.map((p) => {
    const m = p.type === 'image_url' && /^data:([^;]+);base64,(.+)$/.exec(p.image_url.url);
    return m ? { type: 'image', source: { type: 'base64', media_type: m[1], data: m[2] } } : p;
  }));
  const before = messages.slice(0, -1), last = blocks(messages.at(-1).content);
  if (!before.length) return last;
  const chat = before.map((m) => `<${m.role}>\n${m.content}\n</${m.role}>`).join('\n');
  return [{ type: 'text', text: `The chat so far:\n${chat}\n\nThe visitor's new message, which you answer now, with the answer only:` }, ...last];
}

/* One question; `say` gets the words as they come. */
function ask({ messages }, say) {
  const system = messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n') || 'Do what you are asked, and write nothing else.';
  const child = spawn('claude', ['-p', '--model', MODEL, '--system-prompt', system, '--tools', '', '--safe-mode', '--disable-slash-commands', '--strict-mcp-config', '--setting-sources', '',
    '--no-session-persistence', '--input-format', 'stream-json', '--output-format', 'stream-json', '--include-partial-messages', '--verbose'], { cwd: empty, env });
  running.add(child);
  const timer = setTimeout(() => child.kill(), LONGEST);
  const done = new Promise((resolve, reject) => {
    let pending = '', errors = '', result = null;
    child.stdout.setEncoding('utf8').on('data', (d) => {
      const lines = (pending + d).split('\n');
      pending = lines.pop();
      for (const l of lines) {
        let j; try { j = JSON.parse(l); } catch { continue; }
        const delta = j.type === 'stream_event' && j.event.type === 'content_block_delta' && j.event.delta;
        if (delta && delta.type === 'text_delta') say(delta.text);
        if (j.type === 'result') result = j;
      }
    });
    child.stderr.setEncoding('utf8').on('data', (d) => { errors += d; });
    child.on('error', reject);
    child.on('close', () => {
      clearTimeout(timer); running.delete(child);
      if (result && !result.is_error) resolve(result);
      else reject(new Error((result && result.result) || errors.trim() || 'no answer'));
    });
  });
  child.stdin.on('error', () => {});
  child.stdin.end(JSON.stringify({ type: 'user', message: { role: 'user', content: question(messages.filter((m) => m.role !== 'system')) } }) + '\n');
  return { done, stop: () => child.kill() };
}

const bridge = createServer(async (req, res) => {
  if (req.method !== 'POST' || req.headers['x-key'] !== KEY) return res.writeHead(403).end('not from this site');
  let body = '';
  for await (const d of req.setEncoding('utf8')) body += d;
  let input; try { input = JSON.parse(body); } catch { return res.writeHead(400).end('not JSON'); }
  const t = Date.now();
  const most = (input.max_tokens || 600) * LETTERS;
  let text = '', cut = false;
  const one = ask(input, (words) => {
    if (cut) return;
    words = words.slice(0, most - text.length);
    text += words;
    if (text.length >= most) { cut = true; one.stop(); }
    if (!input.stream) return;
    if (!res.headersSent) res.writeHead(200, { 'content-type': 'text/event-stream' });
    res.write(`data: ${JSON.stringify({ response: words })}\n\n`);
  });
  res.on('close', () => { if (!res.writableEnded) one.stop(); });   // the visitor pressed stop
  try {
    await one.done.catch((err) => { if (!cut) throw err; });
    console.log(`[claude] ${MODEL} answered in ${((Date.now() - t) / 1000).toFixed(1)} s${cut ? ', cut at the live model\u2019s length' : ''}`);
    if (input.stream) res.end('data: [DONE]\n\n');
    else res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ response: text }));
  } catch (err) {
    console.error('[claude] no answer:', err.message);   // a plan's limit is said here
    if (res.headersSent) res.end(); else res.writeHead(502).end(err.message);
  }
});

if (spawnSync('claude', ['--version'], { env }).status !== 0) { console.error('The claude command is not on this machine.'); process.exit(1); }
bridge.listen(0, '127.0.0.1', () => {
  const wrangler = (args, more) => spawn('npx', ['wrangler', ...args], { stdio: 'inherit', ...more });
  let site;
  const stop = () => { for (const c of running) c.kill(); if (site) site.kill('SIGINT'); bridge.close(); rmSync(empty, { recursive: true, force: true }); };
  for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { stop(); process.exit(0); });
  // the local record of questions, if it is not there yet
  wrangler(['d1', 'migrations', 'apply', 'cristianserrano-ar-local', '--local', '--env', 'claude'], { env: { ...process.env, CI: '1' }, stdio: 'ignore' }).on('close', () => {
    site = wrangler(['dev', '--env', 'claude', '--var', `CLAUDE_URL:http://127.0.0.1:${bridge.address().port}`, `CLAUDE_KEY:${KEY}`]);
    site.on('close', (code) => { stop(); process.exit(code || 0); });
  });
});
