/* The assistant for other agents (/api/a2a), against a running Worker: a
   message sent again with the same messageId is answered once, and what is
   refused says why.

     node scripts/check-a2a.mjs http://localhost:8787     (npm run dev:worker)
     node scripts/check-a2a.mjs https://cristianserrano.ar

   On a real address it spends one question of the day's allowance (three if
   the second and third are not recognised, which is what it looks for).
   Prints ok or FAIL for each case and exits 1 if any failed. */
const site = process.argv[2];
if (!site) { console.error('usage: node scripts/check-a2a.mjs <address of the site>'); process.exit(2); }
let failed = 0;
const ok = (name, cond, extra = '') => { if (!cond) failed++; console.log(`${cond ? 'ok   ' : 'FAIL '}${name}${extra ? `  ${extra}` : ''}`); };
const post = async (body) => { const at = Date.now(); const r = await fetch(new URL('/api/a2a', site), { method: 'POST', headers: { 'content-type': 'application/json' }, body: typeof body === 'string' ? body : JSON.stringify(body) }); return { ...(await r.json()), ms: Date.now() - at }; };
const send = (messageId, text) => post({ jsonrpc: '2.0', id: 1, method: 'message/send', params: { message: { kind: 'message', role: 'user', messageId, parts: [{ kind: 'text', text }] } } });

ok('what is not JSON is -32700', (await post('{nope')).error?.code === -32700);
ok('an unknown method is -32601', (await post({ jsonrpc: '2.0', id: 1, method: 'nope' })).error?.code === -32601);
ok('a message without text is -32602', (await send('empty', '')).error?.code === -32602);

const id = crypto.randomUUID(), question = 'What languages does he speak?';
const first = send(id, question);
await new Promise((r) => setTimeout(r, 400));   // an agent that gave up at once
const [a, b] = await Promise.all([first, send(id, question)]);
const c = await send(id, question);
const same = (x) => !!x.result && x.result.messageId === a.result?.messageId && x.result.parts[0].text === a.result.parts[0].text;
ok('a question is answered', !!a.result?.parts[0].text, `${a.ms} ms  ${JSON.stringify(a.result?.parts[0].text || a.error).slice(0, 100)}`);
ok('sent again while it is written: the same answer', same(b), `${b.ms} ms`);
ok('sent again after: the same answer', same(c), `${c.ms} ms`);
process.exit(failed ? 1 : 0);
