/* The site's MCP server, checked against the protocol (WEB-34): every case
   of worker/mcp.js, over HTTP, against a running Worker.

     node scripts/check-mcp.mjs http://localhost:8787/mcp     (npm run dev:worker)
     node scripts/check-mcp.mjs https://cristianserrano.ar/mcp

   Prints ok or FAIL for each case and exits 1 if any failed. */
let failed = 0;
const U = process.argv[2];
if (!U) { console.error("usage: node scripts/check-mcp.mjs <address of /mcp>"); process.exit(2); }
const post = async (body, headers = {}) => { const r = await fetch(U, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) }); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {} return { s: r.status, j, t }; };
const M = { 'io.modelcontextprotocol/protocolVersion': '2026-07-28', 'io.modelcontextprotocol/clientCapabilities': {} };
const H = (m, n) => ({ 'mcp-protocol-version': '2026-07-28', 'mcp-method': m, ...(n ? { 'mcp-name': n } : {}) });
const ok = (name, cond, extra = "") => { if (!cond) failed++; console.log((cond ? "ok   " : "FAIL ") + name + (extra ? "  " + extra : "")); };
let r;
r = await fetch(U); ok('GET is 405', r.status === 405);
r = await post({ jsonrpc: '2.0', id: 1, method: 'server/discover', params: { _meta: M } }, H('server/discover'));
ok('discover', r.s === 200 && r.j.result.resultType === 'complete' && r.j.result.supportedVersions[0] === '2026-07-28' && r.j.result.capabilities.tools && r.j.result.ttlMs > 0 && r.j.result.cacheScope === 'public' && r.j.result._meta['io.modelcontextprotocol/serverInfo'].name, JSON.stringify(r.j.result.supportedVersions));
r = await post({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: { _meta: M } }, H('tools/list'));
ok('modern tools/list', r.s === 200 && r.j.result.tools.length === 3 && r.j.result.resultType === 'complete' && !('run' in r.j.result.tools[0]), r.j.result.tools.map((t) => t.name).join(', '));
r = await post({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'search_site', arguments: { query: 'design system team size' }, _meta: M } }, H('tools/call', 'search_site'));
ok('search_site', r.s === 200 && r.j.result.isError === false && r.j.result.structuredContent.results.length > 0 && r.j.result.content[0].text.includes('https://cristianserrano.ar/'), r.j.result.structuredContent.results.map((x) => x.title.slice(0, 40)).join(' | '));
r = await post({ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'read_page', arguments: { path: 'https://cristianserrano.ar/work/this-site' }, _meta: M } }, H('tools/call', 'read_page'));
ok('read_page (whole address, no slash)', r.s === 200 && r.j.result.structuredContent.path === '/work/this-site/' && r.j.result.content[0].text.length > 3000, r.j.result.content[0].text.length + ' chars');
r = await post({ jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'read_page', arguments: { path: '/nope/' }, _meta: M } }, H('tools/call', 'read_page'));
ok('read_page unknown page is a tool error', r.s === 200 && r.j.result.isError === true);
r = await post({ jsonrpc: '2.0', id: 6, method: 'tools/call', params: { name: 'list_pages', arguments: {}, _meta: M } }, H('tools/call', 'list_pages'));
ok('list_pages', r.j.result.structuredContent.pages.length >= 10 && r.j.result.structuredContent.caseStudies.length >= 5, r.j.result.structuredContent.pages.length + ' pages, ' + r.j.result.structuredContent.caseStudies.length + ' case studies');
r = await post({ jsonrpc: '2.0', id: 7, method: 'tools/call', params: { name: 'delete_site', arguments: {}, _meta: M } }, H('tools/call', 'delete_site'));
ok('unknown tool is -32602', r.j.error.code === -32602);
r = await post({ jsonrpc: '2.0', id: 8, method: 'nope', params: { _meta: M } }, H('nope'));
ok('unknown method is 404 -32601', r.s === 404 && r.j.error.code === -32601);
r = await post({ jsonrpc: '2.0', id: 9, method: 'tools/list', params: { _meta: { ...M, 'io.modelcontextprotocol/protocolVersion': '1900-01-01' } } }, { 'mcp-protocol-version': '1900-01-01' });
ok('bad version is 400 -32022 with supported', r.s === 400 && r.j.error.code === -32022 && r.j.error.data.supported.includes('2026-07-28'));
r = await post({ jsonrpc: '2.0', id: 10, method: 'tools/list', params: { _meta: M } }, { 'mcp-protocol-version': '2025-11-25' });
ok('header mismatch is 400 -32020', r.s === 400 && r.j.error.code === -32020);
r = await post({ jsonrpc: '2.0', id: 11, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '1' } } });
ok('legacy initialize', r.s === 200 && r.j.result.protocolVersion === '2025-06-18' && r.j.result.serverInfo.name && r.j.result.capabilities.tools && !('resultType' in r.j.result));
r = await post({ jsonrpc: '2.0', id: 12, method: 'initialize', params: { protocolVersion: '2030-01-01', capabilities: {}, clientInfo: { name: 't', version: '1' } } });
ok('legacy initialize, unknown version -> 2025-11-25', r.j.result.protocolVersion === '2025-11-25');
r = await post({ jsonrpc: '2.0', method: 'notifications/initialized' });
ok('notification is 202, no body', r.s === 202 && r.t === '');
r = await post({ jsonrpc: '2.0', id: 13, method: 'tools/list' }, { 'mcp-protocol-version': '2025-06-18' });
ok('legacy tools/list', r.s === 200 && r.j.result.tools.length === 3 && !('resultType' in r.j.result));
r = await post({ jsonrpc: '2.0', id: 14, method: 'tools/call', params: { name: 'search_site', arguments: { query: '' } } });
ok('legacy call, empty query is a tool error', r.j.result.isError === true);
r = await post({ jsonrpc: '2.0', id: 15, method: 'ping' });
ok('legacy ping', JSON.stringify(r.j.result) === '{}');
r = await post('[{"jsonrpc":"2.0","id":1,"method":"ping"}]'); ok('batch refused', r.s === 400 && r.j.error.code === -32600);
r = await post('{nope'); ok('parse error', r.s === 400 && r.j.error.code === -32700);
r = await post({ jsonrpc: '2.0', id: 16, method: 'ping' }, { origin: 'https://evil.example' }); ok('foreign Origin is 403', r.s === 403);
r = await post({ jsonrpc: '2.0', id: 17, method: 'ping' }, { origin: 'https://cristianserrano.ar' }); ok('own Origin allowed', r.s === 200);

// ---- skills (worker/skills.js): the extension, and the same as a prompt ----
const EXT = 'io.modelcontextprotocol/skills';
const modern = (id, method, params = {}, name) => post({ jsonrpc: '2.0', id, method, params: { ...params, _meta: M } }, H(method, name));
r = await modern(30, 'server/discover');
ok('discover declares skills, resources, and prompts', r.j.result.capabilities.extensions?.[EXT] && r.j.result.capabilities.resources && r.j.result.capabilities.prompts);
r = await modern(31, 'skills/list');
const entry = r.j.result?.skills?.[0];
ok('skills/list', r.s === 200 && r.j.result.resultType === 'complete' && r.j.result.ttlMs > 0 && entry.frontmatter.name === 'check-fit' && !!entry.frontmatter.description, r.j.result.skills.map((s) => s.uri).join(', '));
r = await modern(32, 'skills/get', { uri: entry.uri });
ok('skills/get gives the same entry', JSON.stringify(r.j.result.skill) === JSON.stringify(entry));
r = await modern(33, 'resources/read', { uri: entry.uri }, entry.uri);
const file = r.j.result.contents[0].text, bytes = new TextEncoder().encode(file);
const digest = 'sha256:' + Buffer.from(await crypto.subtle.digest('SHA-256', bytes)).toString('hex');
ok('the file is the one its entry describes', entry.resources.length === 1 && entry.resources[0].size === bytes.length && entry.resources[0].digest === digest && file.startsWith('---\nname: check-fit\n'), bytes.length + ' bytes');
r = await modern(34, 'skills/get', { uri: 'skill://nope/SKILL.md' });
ok('unknown skill is -32602, and says where the names are', r.j.error.code === -32602 && r.j.error.message.includes('skills/list'));
r = await modern(35, 'resources/read', { uri: 'file:///etc/passwd' });
ok('unknown resource is -32602', r.j.error.code === -32602);
r = await modern(36, 'prompts/list');
ok('prompts/list', r.j.result.prompts[0].name === 'check-fit' && r.j.result.prompts[0].arguments[0].name === 'job_description');
r = await modern(37, 'prompts/get', { name: 'check-fit', arguments: { job_description: 'A designer who juggles.' } }, 'check-fit');
ok('prompts/get holds the skill and the job', r.j.result.messages[0].content.text.includes('Never soften a poor fit') && r.j.result.messages[0].content.text.includes('who juggles') && r.j.result.resultType === 'complete');
r = await modern(38, 'prompts/get', { name: 'check-fit' }, 'check-fit');
ok('prompts/get without the job tells the model to ask for it', /not given here.*ask for it/.test(r.j.result.messages[0].content.text));
r = await modern(38, 'prompts/get', { name: 'check-fit', arguments: { job_description: 'We' } }, 'check-fit');
ok('prompts/get with a job cut at its first space says so', /looks cut short/.test(r.j.result.messages[0].content.text));
r = await modern(41, 'tools/call', { name: 'search_site', arguments: { query: 'notice period' } }, 'search_site');
ok('his notice period is found (it is on no page)', /two weeks/.test(r.j.result.structuredContent.results[0].text) && r.j.result.structuredContent.results[0].url.endsWith('/llms.txt'));
r = await modern(42, 'tools/call', { name: 'search_site', arguments: { query: 'automotive HMI design systems' } }, 'search_site');
ok('words that are nowhere are said to be', JSON.stringify(r.j.result.structuredContent.not_found) === '["automotive","hmi"]' && r.j.result.content[0].text.startsWith('Nowhere on the site: automotive, hmi.'), JSON.stringify(r.j.result.structuredContent.not_found));
ok('a result has one address to cite, whole', r.j.result.structuredContent.results.every((x) => !('at' in x) && (x.url === null || x.url.startsWith('https://'))));
r = await post({ jsonrpc: '2.0', id: 39, method: 'prompts/list' }, { 'mcp-protocol-version': '2025-06-18' });
ok('legacy prompts/list', r.s === 200 && r.j.result.prompts.length === 1 && !('resultType' in r.j.result));
r = await modern(40, 'tools/call', { name: 'search_site', arguments: { query: 'led the design team up to 8 designers' } }, 'search_site');
ok('a result links to its section', r.j.result.structuredContent.results.some((x) => /#/.test(x.url || '')), r.j.result.structuredContent.results.map((x) => x.url).join(' '));
process.exit(failed ? 1 : 0);
