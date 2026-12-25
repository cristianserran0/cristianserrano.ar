/* The site's only server code. Everything else is static files, served by
   Cloudflare without running this Worker at all (wrangler.jsonc:
   assets.run_worker_first).

   This file is only the routes. Behind them, four things that know
   nothing of each other, put together in worker/this-site.js:
   - worker/site.js       what the site knows: search, read, list
   - the package "assistant"  the assistant's server side, for any site
   - worker/mcp.js        an MCP server over any such source
   - worker/visits.js     the record of visits (WEB-22)

   Routes:
   - POST /api/ask, /api/image   the assistant, for this site's pages only
   - POST /api/a2a               the assistant, for other agents (A2A)
   - POST /mcp                   the site's text, for other AI tools (MCP)
   - POST /api/event, /api/feedback; GET /api/analytics   visits */

import { siteAssistant, server, ORIGINS } from './this-site.js';
import { json } from 'assistant/server/assistant.js';
import { event, feedback, analytics, forget } from './visits.js';

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (url.pathname === '/mcp') return server(req, env);
    if (url.pathname === '/api/analytics') return req.method === 'GET' ? analytics(req, env) : json(405, { error: 'method' });
    if (url.pathname === '/api/a2a') return req.method === 'POST' ? siteAssistant.a2a(req, env, ctx) : json(405, { error: 'method' });
    const route = { '/api/ask': siteAssistant.ask, '/api/image': siteAssistant.image, '/api/event': event, '/api/feedback': feedback }[url.pathname];
    if (!route) return env.ASSETS.fetch(req);
    if (req.method !== 'POST') return json(405, { error: 'method' });
    // Only this site may call these, so nobody else spends the allowance
    // or writes into the record of visits.
    // The Origin check keeps other websites' pages out; a script can fake
    // the header, so the visit record also has a per-visitor rate limit.
    const origin = req.headers.get('origin') || '';
    if (!ORIGINS.some((re) => re.test(origin))) return json(403, { error: 'origin' });
    if (route !== siteAssistant.ask && env.RECORDS) {
      const { success } = await env.RECORDS.limit({ key: req.headers.get('cf-connecting-ip') || 'unknown' });
      if (!success) return json(429, { error: 'rate' });
    }
    return route(req, env, ctx);
  },
  // Every day (triggers in wrangler.jsonc): records older than three months
  // go, as /privacy/ promises.
  async scheduled(controller, env, ctx) {
    ctx.waitUntil(forget(env));
  },
};
