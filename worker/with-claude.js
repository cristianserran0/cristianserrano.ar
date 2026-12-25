/* The same Worker with Claude in place of Workers AI, on Cristian's machine
   only: `npm run dev:claude` (scripts/with-claude.mjs), the "claude"
   environment in wrangler.jsonc. No deploy uses this file: the site's `main`
   is index.js.

   It is for trying a conversation without spending the day's allowance. The
   answers are Claude's, so they say nothing of how well the live model
   (MODEL, this-site.js) would have answered. */
import site from './index.js';

// What the assistant asks of env.AI: run(model, input), a stream of
// "data: {response}" lines, or { response } when input.stream is not set.
const claude = (env) => ({
  async run(model, input) {
    const res = await fetch(env.CLAUDE_URL, { method: 'POST', headers: { 'content-type': 'application/json', 'x-key': env.CLAUDE_KEY }, body: JSON.stringify(input) });
    if (!res.ok) throw new Error('claude: ' + (await res.text()).slice(0, 300));
    return input.stream ? res.body : res.json();
  },
});

export default {
  fetch: (req, env, ctx) => site.fetch(req, { ...env, AI: claude(env) }, ctx),
};
