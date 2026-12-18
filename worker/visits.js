/* How visitors use the site (WEB-22): what they read, how far, what they
   click, what they ask the assistant and how they rate its answers. Written to
   D1 (binding DB, migrations/), read on /analytics/.

   Private by construction:
   - No cookies, and nothing stored on the visitor's device.
   - A visit is a hash of the day, the address and the browser, with a
     secret salt (VISIT_SALT, a Worker secret). One visit's pages can be
     read together on that day; the next day the same person is someone
     new, and the address itself is never kept.
   - Browsers that send Global Privacy Control or Do Not Track are not
     recorded at all (public/js/visits.js).
   - Bots, by their user assistant, are not recorded.

   Free: D1's free plan refuses writes past its daily allowance; it never
   bills. Recording never slows a page or an answer: it runs after the
   response (ctx.waitUntil), and a failure is only logged. */

const TYPES = new Set(['view', 'scroll', 'click', 'more', 'agent']);
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const BOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|fetch|curl|wget|python|node/i;
const clip = (v, n) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : null);

const noContent = () => new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });
const json = (status, body) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});

export const isBot = (req) => BOT.test(req.headers.get('user-agent') || '');

export async function visitOf(req, env) {
  const day = new Date().toISOString().slice(0, 10);
  const ip = req.headers.get('cf-connecting-ip') || '';
  const ua = req.headers.get('user-agent') || '';
  const bytes = new TextEncoder().encode(`${env.VISIT_SALT || 'local'}|${day}|${ip}|${ua}`);
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return [...hash.slice(0, 8)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/* POST /api/event: one event or { events: [...] }, sent by visits.js
   with sendBeacon. */
export async function event(req, env, ctx) {
  if (!env.DB || isBot(req)) return noContent();
  let body;
  try { body = await req.json(); } catch { return json(400, { error: 'body' }); }
  const list = (Array.isArray(body.events) ? body.events : [body]).slice(0, 20);
  const visit = await visitOf(req, env);
  // the country only (WEB-70); XX is unknown, T1 is Tor
  const cc = req.cf && req.cf.country;
  const country = typeof cc === 'string' && /^[A-Z]{2}$/.test(cc) && cc !== 'XX' && cc !== 'T1' ? cc : null;
  const rows = [];
  for (const e of list) {
    if (!e || !TYPES.has(e.type)) continue;
    const path = clip(e.path, 200);
    if (!path || path[0] !== '/') continue;
    const ref = typeof e.ref === 'string' && /^[a-z0-9-]{1,40}$/.test(e.ref) ? e.ref : null;
    const referrer = typeof e.referrer === 'string' && /^[a-z0-9.-]{1,100}$/i.test(e.referrer) ? e.referrer.toLowerCase() : null;
    rows.push(env.DB.prepare('INSERT INTO events (visit, type, path, ref, referrer, country, detail) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(visit, e.type, path, e.type === 'view' ? ref : null, e.type === 'view' ? referrer : null, e.type === 'view' ? country : null, clip(String(e.detail ?? ''), 200)));
  }
  if (rows.length) ctx.waitUntil(env.DB.batch(rows).catch((err) => console.error('visits: events not saved', err)));
  return noContent();
}

/* /api/ask: the question goes in with its outcome (answered, written:
   an answer written ahead, with no model call, quota, rate, model); when there is an
   answer, the stream is split in two, one half to the visitor, the other
   read to the end here and saved with the question. */
export function keepQuestion(env, ctx, row, stream) {
  if (!env.DB || !ctx) return stream;
  if (!stream) { ctx.waitUntil(saveQuestion(env, row)); return stream; }
  const [out, copy] = stream.tee();
  ctx.waitUntil((async () => {
    const reader = copy.pipeThrough(new TextDecoderStream()).getReader();
    let text = '', pending = '';
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      pending += value;
      const lines = pending.split('\n');
      pending = lines.pop();
      for (const line of lines) {
        const s = line.trim();
        if (!s.startsWith('data:')) continue;
        const p = s.slice(5).trim();
        if (p === '[DONE]') continue;
        // delta.content first: {response} is sometimes a number, its space gone (stream.ts)
        try { const j = JSON.parse(p); const c = j.choices?.[0]?.delta?.content; text += typeof c === 'string' ? c : j.response != null ? String(j.response) : ''; } catch {}
      }
    }
    await saveQuestion(env, { ...row, answer: text });
  })());
  return out;
}
async function saveQuestion(env, r) {
  try {
    await env.DB.prepare('INSERT OR IGNORE INTO questions (id, chat, visit, path, heading, question, answer, outcome) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(r.id, r.chat ?? null, r.visit, clip(r.path, 200), clip(r.heading, 200), clip(r.question, 2000) || '?', r.answer ?? null, r.outcome || 'answered').run();
  } catch (err) { console.error('visits: question not saved', err); }
}
export const questionId = (id) => (typeof id === 'string' && ID.test(id) ? id : crypto.randomUUID());
// the conversation's own id, from the browser; none when it sent none
export const chatId = (id) => (typeof id === 'string' && ID.test(id) ? id : null);

/* POST /api/feedback: a thumb on an answer, then (from the modal) its
   reasons and note. */
export async function feedback(req, env, ctx) {
  if (!env.DB) return noContent();
  let b;
  try { b = await req.json(); } catch { return json(400, { error: 'body' }); }
  if (typeof b.id !== 'string' || !ID.test(b.id) || (b.rating !== 'up' && b.rating !== 'down')) return json(400, { error: 'body' });
  const reasons = Array.isArray(b.reasons) ? JSON.stringify(b.reasons.filter((x) => typeof x === 'string').slice(0, 6).map((x) => x.slice(0, 60))) : null;
  ctx.waitUntil(env.DB.prepare('UPDATE questions SET rating = ?, reasons = COALESCE(?, reasons), note = COALESCE(?, note) WHERE id = ?')
    .bind(b.rating, reasons, clip(b.note, 1000), b.id).run()
    .catch((err) => console.error('visits: rating not saved', err)));
  return noContent();
}

/* GET /api/analytics?days=30: everything /analytics/ shows. Only through
   Cloudflare Access (allowed()); without it, a plain 404, as if there
   were nothing here. */
export async function analytics(req, env) {
  if (!(await allowed(req, env)) || !env.DB) return new Response('Not found', { status: 404 });
  const days = Math.min(365, Math.max(1, parseInt(new URL(req.url).searchParams.get('days'), 10) || 30));
  const since = new Date(Date.now() - days * 864e5).toISOString().slice(0, 10);
  const q = (sql, ...args) => env.DB.prepare(sql).bind(...args).all().then((r) => r.results);
  // A visit's origin: the tag of my document's link if it had one, else
  // the site it came from, else direct. It got in touch if it clicked
  // email, LinkedIn or Contact.
  const VISITS = `SELECT visit,
      COALESCE(MAX(ref), MAX(referrer), 'direct') AS origin,
      MAX(country) AS country,
      MAX(type = 'click' AND detail IN ('email', 'linkedin', 'contact')) AS touched
    FROM events WHERE at >= ?1 GROUP BY visit`;
  const [totals, daily, origins, originPages, countries, countryPages, originCountries, pages, more, questions] = await Promise.all([
    q(`WITH v AS (${VISITS}) SELECT
         (SELECT COUNT(*) FROM v) AS visits,
         (SELECT COUNT(*) FROM v WHERE origin IN ('cv', 'letter', 'pdf')) AS documents,
         (SELECT SUM(touched) FROM v) AS touched,
         (SELECT COUNT(DISTINCT visit) FROM events WHERE type = 'click' AND detail = 'cv' AND at >= ?1) AS cv,
         (SELECT COUNT(*) FROM events WHERE type = 'view' AND at >= ?1) AS views,
         (SELECT COUNT(*) FROM questions WHERE at >= ?1) AS questions,
         (SELECT COUNT(DISTINCT COALESCE(chat, visit)) FROM questions WHERE at >= ?1) AS chats,
         (SELECT COUNT(*) FROM questions WHERE rating = 'up' AND at >= ?1) AS up,
         (SELECT COUNT(*) FROM questions WHERE rating = 'down' AND at >= ?1) AS down`, since),
    q(`SELECT substr(at, 1, 10) AS day, COUNT(DISTINCT visit) AS visits
         FROM events WHERE at >= ? GROUP BY day ORDER BY day`, since),
    q(`WITH v AS (${VISITS}) SELECT origin, COUNT(*) AS visits, SUM(touched) AS touched
         FROM v GROUP BY origin ORDER BY visits DESC`, since),
    // what each origin's visits read
    q(`WITH v AS (${VISITS}) SELECT v.origin, e.path, COUNT(DISTINCT e.visit) AS visits
         FROM v JOIN events e ON e.visit = v.visit AND e.type = 'view' AND e.at >= ?1
         GROUP BY v.origin, e.path ORDER BY visits DESC`, since),
    // where visits were, what each country's visits read, and each origin's countries (WEB-70)
    q(`WITH v AS (${VISITS}) SELECT country, COUNT(*) AS visits, SUM(touched) AS touched
         FROM v GROUP BY country ORDER BY visits DESC`, since),
    q(`WITH v AS (${VISITS}) SELECT v.country, e.path, COUNT(DISTINCT e.visit) AS visits
         FROM v JOIN events e ON e.visit = v.visit AND e.type = 'view' AND e.at >= ?1
         GROUP BY v.country, e.path ORDER BY visits DESC`, since),
    q(`WITH v AS (${VISITS}) SELECT origin, country, COUNT(*) AS visits
         FROM v GROUP BY origin, country ORDER BY visits DESC`, since),
    // pages, and how many of their visits read to the end
    q(`SELECT path, SUM(type = 'view') AS views, COUNT(DISTINCT CASE WHEN type = 'view' THEN visit END) AS visits,
         COUNT(DISTINCT CASE WHEN type = 'scroll' AND detail = '100' THEN visit END) AS ended
         FROM events WHERE at >= ? AND type IN ('view', 'scroll') GROUP BY path HAVING views > 0 ORDER BY views DESC`, since),
    q(`SELECT path, detail, COUNT(*) AS opened
         FROM events WHERE type = 'more' AND at >= ? GROUP BY path, detail ORDER BY opened DESC LIMIT 30`, since),
    // each question with where its visitor came from, for the chat's header
    q(`WITH v AS (${VISITS}) SELECT q.id, COALESCE(q.chat, q.visit) AS chat, q.at, q.path, q.heading, q.question,
         q.answer, q.outcome, q.rating, q.reasons, q.note, v.origin, v.country
         FROM questions q LEFT JOIN v ON v.visit = q.visit WHERE q.at >= ?1 ORDER BY q.at LIMIT 500`, since),
  ]);
  return json(200, { days, since, totals: totals[0], daily, origins, originPages, countries, countryPages, originCountries, pages, more, questions });
}

/* Cloudflare Access puts a signed token on every request it lets through
   (Cf-Access-Jwt-Assertion). It is checked here against Access's public
   keys, the team's address and the application's audience (ACCESS_TEAM,
   ACCESS_AUD), so a forged header gets nowhere. With neither set, nothing
   is allowed. ANALYTICS_OPEN is set only by `npm run dev:worker`. */
async function allowed(req, env) {
  if (env.ANALYTICS_OPEN === '1') return true;
  if (!env.ACCESS_TEAM || !env.ACCESS_AUD) return false;
  const token = req.headers.get('cf-access-jwt-assertion') || '';
  const [h, p, s] = token.split('.');
  if (!h || !p || !s) return false;
  try {
    const text = (part) => new TextDecoder().decode(bytes(part));
    const header = JSON.parse(text(h)), payload = JSON.parse(text(p));
    const issuer = `https://${env.ACCESS_TEAM}.cloudflareaccess.com`;
    if (payload.iss !== issuer || ![].concat(payload.aud).includes(env.ACCESS_AUD) || payload.exp * 1000 < Date.now()) return false;
    const { keys } = await (await fetch(`${issuer}/cdn-cgi/access/certs`)).json();
    const jwk = keys.find((k) => k.kid === header.kid);
    if (!jwk) return false;
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    return await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, bytes(s), new TextEncoder().encode(`${h}.${p}`));
  } catch { return false; }
}
function bytes(b64url) {
  const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (b64url.length % 4)) % 4);
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

/* Records older than three months are deleted, as /privacy/ says. Run
   every day by the Worker's cron trigger (index.js, wrangler.jsonc). */
export async function forget(env) {
  if (!env.DB) return;
  const before = new Date(Date.now() - 90 * 864e5).toISOString();   // three months, as /privacy/ says
  await env.DB.batch([
    env.DB.prepare('DELETE FROM events WHERE at < ?').bind(before),
    env.DB.prepare('DELETE FROM questions WHERE at < ?').bind(before),
  ]);
}
