import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import fs from 'node:fs';
import path from 'node:path';

/* Dev server only. The stylesheet is one entry file (src/styles/index.css)
   that imports all the others, and the dev server puts a copy of it into
   every page it serves. A change to an IMPORTED file did not refresh that
   copy: pages were served with the previous styles, and the current ones
   were swapped in a frame later -- a flash, and every transition playing
   on every page load. So when any other stylesheet changes, the entry
   file is marked as changed too, which makes the server rebuild its copy. */
const entry = path.resolve('src/styles/index.css');
const dsRoot = fs.realpathSync('node_modules/csds') + path.sep;
const assistantRoot = fs.realpathSync('node_modules/assistant') + path.sep;
const freshStyles = {
  name: 'fresh-styles',
  apply: 'serve',
  handleHotUpdate({ file }) {
    if (file.endsWith('.css') && (file.includes('/src/styles/') || file.startsWith(dsRoot) || file.startsWith(assistantRoot)) && path.resolve(file) !== entry) {
      const now = new Date();
      fs.utimesSync(entry, now, now);
    }
  },
};

/* Dev server only: the answers to review checks (components/Check.astro,
   public/js/review.js). POST /__review appends one answer to
   review/answers.jsonl; GET returns the latest answer per check id. The
   folder is git-ignored, and nothing of this exists in the built site. */
const answers = path.resolve('review/answers.jsonl');
const reviewAnswers = {
  name: 'review-answers',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use('/__review', (req, res) => {
      const reply = (status, body) => { res.statusCode = status; res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(body)); };
      if (req.method === 'GET') {
        const latest = {};
        if (fs.existsSync(answers)) {
          for (const line of fs.readFileSync(answers, 'utf8').split('\n')) {
            if (!line.trim()) continue;
            try { const a = JSON.parse(line); latest[a.id] = a; } catch { /* a torn line: skip it */ }
          }
        }
        return reply(200, latest);
      }
      if (req.method !== 'POST') return reply(405, { error: 'method' });
      let raw = '';
      req.on('data', (c) => { raw += c; if (raw.length > 20000) req.destroy(); });
      req.on('end', () => {
        let a;
        try { a = JSON.parse(raw); } catch { return reply(400, { error: 'json' }); }
        if (typeof a.id !== 'string' || !['yes', 'no', 'comment'].includes(a.answer)) return reply(400, { error: 'fields' });
        const entry = { at: new Date().toISOString(), id: a.id, page: String(a.page || ''), question: String(a.question || ''), answer: a.answer, comment: String(a.comment || '') };
        fs.mkdirSync(path.dirname(answers), { recursive: true });
        fs.appendFileSync(answers, JSON.stringify(entry) + '\n');
        reply(200, { ok: true });
      });
    });
  },
};

/* The design system's scripts (csds/behaviour/) are served at /js/, beside the
   site's own (public/js/), so a page names both the same way. The dev server
   answers for them; the build copies them into dist/js/, where
   scripts/page-scripts.mjs joins and names them. The folder holds nothing
   but the system's scripts, so there is no name that can clash with the
   site's. */
const behaviour = path.join(dsRoot, 'behaviour');
const served = {
  ...Object.fromEntries(fs.readdirSync(behaviour).filter((f) => f.endsWith('.js')).map((f) => [f, path.join(behaviour, f)])),
  'assistant-waiting.js': path.join(assistantRoot, 'app/waiting.js'),   // the assistant's, for its first screen
};
const systemScripts = {
  name: 'system-scripts',
  hooks: {
    'astro:server:setup': ({ server }) => {
      server.middlewares.use('/js/', (req, res, next) => {
        const file = served[path.basename((req.url || '').split('?')[0])];
        if (!file) return next();
        res.setHeader('content-type', 'text/javascript');
        res.setHeader('cache-control', 'no-cache');
        res.end(fs.readFileSync(file));
      });
    },
    'astro:build:done': ({ dir }) => {
      const to = path.join(dir.pathname, 'js');
      fs.mkdirSync(to, { recursive: true });
      for (const [name, file] of Object.entries(served)) fs.copyFileSync(file, path.join(to, name));
    },
  },
};

/* /agentic/ is a first pass (WEB-88): on the previews, not on the live site. */
const previewsOnly = {
  name: 'previews-only',
  hooks: {
    'astro:build:done': ({ dir }) => {
      if (process.env.WORKERS_CI_BRANCH === 'master') fs.rmSync(path.join(dir.pathname, 'agentic'), { recursive: true, force: true });
    },
  },
};

export default defineConfig({
  // The real address: canonical links, sharing tags, structured data and
  // the sitemap are all built from it. (Not www.: that redirects here.)
  site: 'https://cristianserrano.ar',
  // Every address ends in a slash. The dev server would answer one typed
  // without it (/about, /cv) with its 404 page, while Cloudflare adds the
  // slash; so on the dev server only, both are accepted.
  trailingSlash: process.argv.includes('dev') ? 'ignore' : 'always',
  // Old addresses that now live on Home. public/_redirects sends them on
  // with a 301 on Cloudflare; these do the same on the dev server, and
  // leave a small redirect page in the build as a fallback.
  redirects: { '/cv/': '/', '/work/': '/' },
  // A page is fetched once a link to it is on screen, so it is there by the
  // click (phones have no pointer to rest on a link). Only its HTML, about
  // 20 KB, and nothing in it runs: a page not opened is not a visit
  // (public/js/visits.js). A case study's first image: WorkTiles.astro.
  // The dev server builds each page when asked, so there it waits for the pointer.
  prefetch: { prefetchAll: true, defaultStrategy: process.argv.includes('dev') ? 'hover' : 'viewport' },
  integrations: [systemScripts, previewsOnly, sitemap({ filter: (page) => !page.includes('/styleguide') && !page.includes('/agentic') && !page.includes('/analytics') && !page.includes('/template') && !page.includes('/assistant-patterns') && !page.includes('/work/justrelate/') && !page.includes('/privacy') && !page.includes('/work/openbank-insurances') })],
  vite: {
    plugins: [freshStyles, reviewAnswers],
    // A small script would be written into the page itself, and the
    // Content-Security-Policy (script-src 'self') blocks inline scripts:
    // scripts are always files.
    // The assistant's chat is a React app (the package "assistant"), loaded by a
    // script in Layout.astro; no page uses a React component, so Astro's
    // React integration is not needed, only the JSX compiled.
    esbuild: { jsx: 'automatic' },
    // the system's Icon.astro and the assistant's app are source: compiled with the site
    ssr: { noExternal: ['csds', 'assistant'] },
    // one React, also when the assistant is linked to its own clone (npm run assistant:link)
    resolve: { dedupe: ['react', 'react-dom'] },
    // The dev server prepares packages in advance. The assistant is source, so
    // it is left as it is, and React, which only it imports, is named here.
    optimizeDeps: { exclude: ['assistant'], include: ['react', 'react-dom', 'react-dom/client', 'react/jsx-runtime', 'react/jsx-dev-runtime'] },
    build: { assetsInlineLimit: (file) => (/\.(m?js|tsx?)$/.test(file) ? false : undefined) },
  },
  build: {
    // Always emit CSS as files. Inlined <style> would be blocked by the
    // Content-Security-Policy in public/_headers (style-src 'self').
    inlineStylesheets: 'never',
  },
});
