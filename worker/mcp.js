/* An MCP server over a source (WEB-34): the Model Context Protocol, over
   HTTP, written by hand like the A2A endpoint -- no SDK, no state.

   mcp({ source, skills, origin, origins, info, instructions }) gives a handler for
   one address (this site: /mcp). `source` is anything with search(),
   read() and list() (worker/site.js). Another AI tool -- Claude, ChatGPT,
   Cursor -- connects to the address and gets three read-only tools:

   search_site   the sections that best match a query
   read_page     one page, whole
   list_pages    every page with its sections, and the case studies

   and the site's skills (worker/skills.js): how to do one task well with
   those tools, each a SKILL.md. A skill is offered two ways, from one file:
   - as MCP's Skills extension (io.modelcontextprotocol/skills): skills/list,
     skills/get, and the file itself by resources/read. The agent picks it by
     its description. New in 2026, so few apps do this yet.
   - as a prompt: prompts/list, prompts/get. The person picks it, for example
     as a slash command, and gives what it asks for.

   Nothing here calls a model, so it spends none of the AI allowance; what
   it returns is the site's public text, the same a visitor reads.

   Two revisions of the protocol are spoken, told apart by how the client
   opens (as the 2026-07-28 revision says to):
   - 2026-07-28: no handshake. Every request carries its version in
     params._meta; "server/discover" says what the server offers; every
     result has a resultType.
   - 2025-11-25 and earlier: the client sends "initialize" first, then
     "notifications/initialized", then its requests. Still what most
     clients speak.
   Either way one POST is one JSON-RPC message, answered with one JSON
   object. No sessions, no streams: GET and DELETE are refused (405).

   Who may call: anything without an Origin header (servers, apps,
   command-line clients). A browser page is let in only from `origins`;
   the protocol asks servers to check Origin, though nothing here is
   private. Rate-limited per caller (env.RECORDS). Not recorded as a
   visit. */

const MODERN = '2026-07-28';
const LEGACY = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
const V = 'io.modelcontextprotocol/protocolVersion';
const TTL = 3_600_000;   // a client may keep the list of tools for an hour: it changes only with a deploy

const SKILLS = 'io.modelcontextprotocol/skills';

export function mcp({ source, skills = [], origin, origins = [], info, instructions }) {
  const abs = (path) => (path ? origin + path : null);

  const TOOLS = [
    {
      name: 'search_site',
      title: 'Search the site',
      description: 'Search the public text of the site and get back the sections that best match. Keyword search: use the words you expect on the page (for example "design system team size" or "notice period"), one subject at a time. It returns the nearest sections even when none is about it: not_found lists the words of the query that are nowhere on the site. Cite a result by its url; path is for read_page.',
      inputSchema: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'What to look for.' },
          limit: { type: 'integer', minimum: 1, maximum: 8, description: 'How many sections at most. Default 4.' },
          exclude_path: { type: 'string', description: 'A page to leave out, by its path (for example "/about/").' },
        },
        required: ['query'],
      },
      annotations: { readOnlyHint: true },
      run({ query, limit, exclude_path }) {
        if (typeof query !== 'string' || !query.trim()) return fail('query: a non-empty string is needed');
        const max = Number.isInteger(limit) ? Math.min(8, Math.max(1, limit)) : 4;
        const asked = query.slice(0, 2000), not_found = source.absent ? source.absent(asked) : [];
        const results = source.search(asked, { except: typeof exclude_path === 'string' ? exclude_path : '', max, chars: 14_000, summary: true })
          .map((e) => ({ title: e.title, url: abs(e.at || e.path), page: e.page || null, path: e.path, text: e.text }));
        return done(
          (not_found.length ? `Nowhere on the site: ${not_found.join(', ')}.\n\n` : '') +
          (results.length ? results.map((r) => `## ${r.title}${r.url ? `\n${r.url}` : ''}\n\n${r.text}`).join('\n\n---\n\n') : 'Nothing on the site matches that.'),
          { not_found, results });
      },
    },
    {
      name: 'read_page',
      title: 'Read a page',
      description: 'The whole text of one page of the site, by its path (for example "/" for the CV, or "/work/openbank-design-system/"). list_pages gives the paths.',
      inputSchema: {
        type: 'object',
        properties: { path: { type: 'string', description: 'The page\'s path, starting and ending with "/".' } },
        required: ['path'],
      },
      annotations: { readOnlyHint: true },
      run({ path }) {
        if (typeof path !== 'string') return fail('path: a string is needed');
        // a whole address, or a path without its slashes, is still that page
        let p = path.trim().replace(origin, '').replace(/[#?].*$/, '');
        if (!p.startsWith('/')) p = '/' + p;
        if (!p.endsWith('/')) p += '/';
        const page = source.read(p);
        if (!page) return fail(`No page at "${path}". list_pages gives the paths.`);
        const out = { path: page.path, url: abs(page.path), title: page.title, name: page.name, sections: page.sections };
        return done(
          `# ${page.title}\n${out.url}\n\n` + page.sections.map((s) => (s.heading === 'intro' ? s.text : `## ${s.heading}\n${s.text}`)).join('\n\n'),
          out);
      },
    },
    {
      name: 'list_pages',
      title: 'List the pages',
      description: 'Every page of the site with its sections, and the case studies with their client, years, role and a one-line summary.',
      inputSchema: { type: 'object', additionalProperties: false },
      annotations: { readOnlyHint: true },
      run() {
        const l = source.list();
        const pages = l.pages.map((p) => ({ ...p, url: abs(p.path), sections: p.sections.map((s) => ({ ...s, url: abs(s.path) })) }));
        const caseStudies = l.caseStudies.map((c) => ({ ...c, url: abs(c.path) }));
        return done(
          '# Pages\n' + pages.map((p) => `- ${p.name}: ${p.url}${p.sections.length ? `\n  sections: ${p.sections.map((s) => s.heading).join('; ')}` : ''}`).join('\n') +
          '\n\n# Case studies\n' + caseStudies.map((c) => `- ${c.title} (${c.client}, ${c.years}). Role: ${c.role}. ${c.summary} ${c.url}`).join('\n'),
          { pages, caseStudies });
      },
    },
  ];
  const listed = TOOLS.map(({ run, ...tool }) => tool);

  // Each skill: its entry (what a client checks the file against: its size and
  // digest), its file, and the prompt. Made once, at the first request.
  let made = null;
  const offered = () => (made ??= Promise.all(skills.map(async (s) => {
    const uri = `skill://${s.name}/SKILL.md`, bytes = new TextEncoder().encode(s.file);
    const digest = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map((b) => b.toString(16).padStart(2, '0')).join('');
    return {
      skill: s,
      entry: { uri, frontmatter: s.front, resources: [{ uri, digest: `sha256:${digest}`, size: bytes.length }] },
      resource: { uri, name: s.name, title: s.title, description: s.description, mimeType: 'text/markdown', size: bytes.length },
      file: { uri, mimeType: 'text/markdown', text: s.file },
      // (not required: some clients cut what is typed at the first space, and
      // the text may already be in the conversation)
      prompt: { name: s.name, title: s.title, description: s.description, arguments: s.input ? [{ ...s.input, required: false }] : [] },
    };
  })));
  const capabilities = { tools: {}, ...(skills.length ? { resources: {}, prompts: {} } : {}) };

  return async function handle(req, env) {
    if (req.method !== 'POST') return new Response(null, { status: 405, headers: { allow: 'POST' } });
    const from = req.headers.get('origin');
    if (from && !origins.some((re) => re.test(from))) return reply(403, null, { code: -32600, message: 'Origin not allowed' });
    if (env.RECORDS) {
      const { success } = await env.RECORDS.limit({ key: 'mcp:' + (req.headers.get('cf-connecting-ip') || 'unknown') });
      if (!success) return reply(429, null, { code: -32000, message: 'Rate limited: try again in a minute' });
    }

    let body;
    try { body = await req.json(); } catch { return reply(400, null, { code: -32700, message: 'Parse error' }); }
    // one message a POST: no batches
    if (!body || Array.isArray(body) || body.jsonrpc !== '2.0') return reply(400, null, { code: -32600, message: 'Invalid Request: one JSON-RPC 2.0 message' });
    const id = typeof body.id === 'string' || typeof body.id === 'number' ? body.id : null;
    // a notification, or a response: accepted, nothing to say
    if (id === null || typeof body.method !== 'string') return new Response(null, { status: 202 });

    const params = body.params && typeof body.params === 'object' ? body.params : {};
    const meta = params._meta && typeof params._meta === 'object' ? params._meta : {};
    const header = req.headers.get('mcp-protocol-version');
    const modern = typeof meta[V] === 'string';
    const version = modern ? meta[V] : header;

    if (modern) {
      const supported = { supported: [MODERN, ...LEGACY], requested: version };
      if (version !== MODERN) return reply(400, id, { code: -32022, message: 'Unsupported protocol version', data: supported });
      if (header && header !== version) return reply(400, id, { code: -32020, message: 'MCP-Protocol-Version does not match the request' });
      const named = req.headers.get('mcp-method');
      if (named && named !== body.method) return reply(400, id, { code: -32020, message: 'Mcp-Method does not match the request' });
    } else if (header && !LEGACY.includes(header) && body.method !== 'initialize') {
      return reply(400, id, { code: -32022, message: 'Unsupported protocol version', data: { supported: [MODERN, ...LEGACY], requested: header } });
    }
    // Results of the current revision say what they are, and who sent them.
    const result = (r, cached) => reply(200, id, null, modern
      ? { resultType: 'complete', ...r, ...(cached ? { ttlMs: TTL, cacheScope: 'public' } : {}), _meta: { 'io.modelcontextprotocol/serverInfo': info } }
      : r);

    // Asked for by a name there is none of: which, and where the names are.
    const unknown = (what, name, list) => reply(modern ? 400 : 200, id, { code: -32602, message: `Unknown ${what}: ${String(name).slice(0, 100)}. ${list} gives the names.` });

    switch (body.method) {
      case 'server/discover':
        return result({ supportedVersions: [MODERN, ...LEGACY], capabilities: { ...capabilities, ...(skills.length ? { extensions: { [SKILLS]: {} } } : {}) }, instructions }, true);
      case 'initialize': {
        const asked = typeof params.protocolVersion === 'string' ? params.protocolVersion : '';
        return reply(200, id, null, { protocolVersion: LEGACY.includes(asked) ? asked : LEGACY[0], capabilities, serverInfo: info, instructions });
      }
      case 'ping':
        return reply(200, id, null, {});
      case 'tools/list':
        return result({ tools: listed }, true);
      case 'tools/call': {
        const tool = TOOLS.find((t) => t.name === params.name);
        if (!tool) return unknown('tool', params.name, 'tools/list');
        const args = params.arguments && typeof params.arguments === 'object' ? params.arguments : {};
        return result(tool.run(args));
      }
      case 'skills/list':
        return result({ skills: (await offered()).map((o) => o.entry) }, true);
      case 'skills/get': {
        const o = (await offered()).find((x) => x.entry.uri === params.uri);
        return o ? result({ skill: o.entry }, true) : unknown('skill', params.uri, 'skills/list');
      }
      case 'resources/list':
        return result({ resources: (await offered()).map((o) => o.resource) }, true);
      case 'resources/templates/list':
        return result({ resourceTemplates: [] }, true);
      case 'resources/read': {
        const o = (await offered()).find((x) => x.entry.uri === params.uri);
        return o ? result({ contents: [o.file] }, true) : unknown('resource', params.uri, 'resources/list');
      }
      case 'prompts/list':
        return result({ prompts: (await offered()).map((o) => o.prompt) }, true);
      case 'prompts/get': {
        const o = (await offered()).find((x) => x.prompt.name === params.name);
        if (!o) return unknown('prompt', params.name, 'prompts/list');
        const { input, description, instructions: steps } = o.skill;
        const asked = input && params.arguments && params.arguments[input.name], given = typeof asked === 'string' ? asked.trim() : '';
        const name = input && input.name.replace(/_/g, ' '), whole = given.split(/\s+/).length > 3;
        const text = steps + (given ? `\n\n${name.toUpperCase()}\n"""\n${given.slice(0, 20_000)}\n"""` : '') +
          (input && !whole ? `\n\nThe ${name} ${given ? 'above looks cut short' : 'was not given here'}: use the one in this conversation, or, if there is none, ask for it before anything else.` : '');
        return result({ description, messages: [{ role: 'user', content: { type: 'text', text } }] });
      }
      default:
        return reply(modern ? 404 : 200, id, { code: -32601, message: 'Method not found' });
    }
  };
}

// A tool's answer: text for the model to read, and the same as data.
const done = (text, structuredContent) => ({ content: [{ type: 'text', text }], structuredContent, isError: false });
// A tool that could not do what was asked says so in its result, so the
// model reads why and can try again.
const fail = (text) => ({ content: [{ type: 'text', text }], isError: true });

function reply(status, id, error, result) {
  return new Response(JSON.stringify(error ? { jsonrpc: '2.0', id, error } : { jsonrpc: '2.0', id, result }), {
    status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}
