# CLAUDE.md

How Cristian and Claude pair on this repo, for any session. Written 2026-11-28
from a long local session and last reviewed 2026-12-18; where something was
not verified it says so. `README.md` is for visitors to the repository; this
file is for pairing.

## 1. What this is

Cristian Serrano's portfolio (he is a product designer; the audience is
hiring managers). The site itself is a portfolio piece: its design system,
its code and its AI assistant are part of what is being shown.

- **Astro**, static output (`dist/`). Plain `.astro` pages and small
  vanilla scripts in `public/js/`. The one exception is the assistant's
  chat, a React app (its own repository, `cristianserran0/assistant`), bundled into one hashed file that
  every page loads; no page uses a React component, and Astro's React
  integration is not installed (the JSX is compiled by Vite).
- **Cloudflare Worker** (`wrangler.jsonc`, `worker/index.js`) serves the
  static files. Only `/api/*` and `/mcp` run code: `/api/ask` (the assistant),
  `/api/event` and `/api/feedback` (visits), `/api/analytics` (read by `/analytics/`),
  `/api/a2a` (the assistant for other agents: Agent2Agent JSON-RPC
  `message/send`, described by `public/.well-known/agent-card.json`; no
  Origin check, rate-limited, not recorded; a message sent again with its
  `messageId` within ten minutes gets the first answer from Cloudflare's cache,
  `assistant/server/once.js`), `/mcp` (the site's text for
  other AI tools: a Model Context Protocol server with three read-only
  tools, `search_site`, `read_page`, `list_pages`, and a skill, `check-fit`; it
  calls no model; not recorded).
- **The assistant and the site are two things** (WEB-32). In the Worker:
  `site.js` is what the site knows (search, read, list) and nothing about
  chat; `assistant/server/assistant.js` is the assistant's server side and knows nothing
  of this site; `mcp.js` is an MCP server over any such source;
  `this-site.js` puts them together with this site's rules and model;
  `index.js` is only the routes. Keep it that way: nothing about Cristian
  in `assistant/server/assistant.js` or `mcp.js`, nothing about chat in `site.js`. The
  assistant searches in code before one model call; the model is never
  given tools to call (that would double the use of the free allowance).
  `assistant/server/mcp-source.js` is a source that is a remote MCP server, for the
  assistant on another tool; this site does not use it. The same line
  runs through the browser: `assistant/app/` is the app and takes this
  site as configuration from `src/data/assistant-site.ts`.
- **Skills** (WEB-89, since 2026-12-25): the app writes how to do one task, the
  assistant uses it, and MCP offers it to others. Each is a `SKILL.md` in
  `worker/skills/` (the Agent Skills format), put to use in `worker/skills.js`.
  There is one, `check-fit`. It is picked in code (the page names it, or its
  `when`), never by the model. Its answer is made of evidence: for each
  requirement the model copies a sentence of the site and says it in its own
  words; `assistant/server/skills.js` shows those words, with a source (a chip,
  `csds/core/components/source.css`), only if the copy is on the site, is about
  the requirement, and says as much. The rest is listed as worth double-checking with him (Cristian, 2026-12-25: what the site doesn't say is a question for him, not a lack). The
  answer opens with a verdict, good or poor and plainly (Cristian, 2026-12-25:
  "don't be timid"), worked out in code from what was found (`level`), never by
  the model. That verdict stands for the whole chat: "so is he a good fit?"
  (`again` in `worker/skills.js`) gets it once more in code, and any other question
  after it is told it. After the verdict comes the model's own view in two sentences: judgement, so it may hold no name, number, or praise that hides a gap (`view` in `assistant/server/skills.js`). Its rules are strict on facts and loose on words: a sentence that means the same counts, and one the words can't confirm is "close", not missing. What isn't found counts half, as a close one does, and a known gap (`lacks` in `worker/skills.js`: other languages, German above B1, far larger teams, car and device interfaces, XR, 3D for the web, running operations other than design operations) counts nothing and is listed as "Known gaps" (Cristian, 2026-12-25); `meets` there holds "or equivalent experience", met by his years. No more special cases: the assistant is a proof of concept, and most recruiters' agents read the pages and the PDF, so what it misses is said in the content first (Cristian, 2026-12-25); so a strong fit is 70% shown, a good one 40%, and a poor one less than a quarter. Character traits in an ad are not counted (`leave`), nor what the company says of itself. The words an ad uses for what the site calls something else are
  `alike` in `worker/skills.js`: a requirement wrongly missed is usually fixed
  there. No quotations: he finds a source reads better. `/mcp` offers it as a skill (`skills/list`,
  `skills/get`, `resources/read`; few apps read these yet) and as a prompt.
  After a change to it, to the model, or to its prompt: `node
  scripts/check-fit.mjs <address> [ai|lead|brand|short|own|consumer]`, one real question
  each. How to write an answer on any site is `assistant/server/writing.js`;
  only what is about this site stays in `this-site.js`.
- **Visits** (WEB-22, `worker/visits.js`, `public/js/visits.js`): page
  views, scroll depth, clicks, "Read more", the assistant's questions with their
  answers and ratings, and the country of the visit (the code only, never the
  city), kept in D1 (EU). No cookies: a visit is a daily hash
  of a secret salt, IP and browser. Bots and Do Not Track / GPC are skipped.
  `?r=<tag>` on a link Cristian sends with an application records the tag,
  then leaves the address. `/analytics/` shows it all, for Cristian only, behind
  Cloudflare Access. Google Analytics and etracker are gone; do not add
  third-party analytics back.
- **The Assistant** (called the Guide until 2026-11-30, then the Agent
  until 2026-12-09; stored chats and the database keep older names).
  In documentation and reference text, "AI assistant" is fine where it
  reads better. "Agent" is kept free for agents that may come: it stays only in the A2A
  protocol's own names, the stored chats' keys (`agent-chats`,
  `agent-kept`, `agent-current`: renaming them would drop visitors'
  chats), and the `agent` event type in the database. An app beside every page
  (the package `assistant`, `public/js/assistant-host.js`,
  `src/data/assistant-site.ts`). Every question, typed or picked from
  the empty assistant's cards, goes to `/api/ask`. The questions the assistant
  itself offers (the cards, the two on each case study, and the follow-ups
  under an answer) have their answers written ahead in
  `src/data/assistant-answers.js`: the Worker sends those down the same
  stream, recorded with the outcome `written`, and calls no model. When a
  page's text changes, its answers there change with it by hand. Anything
  else calls Workers AI (free plan, rate-limited, never billed). Preview
  deploys spend the same daily allowance as the live site: test the model
  with three or four questions, not twenty. The Worker knows what the visitor is
  reading from `dist/site/pages.json`, built by `scripts/site-index.mjs`
  after each build. `public/llms.txt` is the assistant's summary of
  Cristian (also the place for work he did that no page tells: the fit check can cite it), sent with every question, with the whole page the visitor is
  on. Beyond that the assistant has a knowledge base: every section of every
  page plus `worker/knowledge.txt` (what's true but not on the pages: an
  at-a-glance for recruiters, how the site is made). The Worker searches
  it per question (keyword search, `search()` in `worker/site.js`) and
  adds the best matches. Anything in `knowledge.txt` can reach a visitor,
  so it holds only what's public. The other answers written in `src/data/assistant-site.ts`
  are only the fallback when the AI cannot answer. There are no tours.
- **The context picker** (WEB-39): the page the visitor is on always goes
  with a question and has no chip. The target button beside the paperclip
  lets them point at parts of it (a section, an article under a heading, a
  figure with a caption; Shift picks several, five at most); each is a chip
  in the input. Only names are sent; the Worker finds them in its own text.
  664px and up. The picking itself is in `assistant-host.js`.
  The picker also takes what the index cannot look up: an earlier answer,
  a control (a button or link, by its name), and the parts of a page kept
  out of the index; these go as their own text, cut at 600 characters. What
  the live site's controls do is written in `worker/knowledge.txt`, so the
  assistant can explain one that was pointed at; keep that list to what is
  live.
  Selected text is context too: selecting on the page or in an answer
  shows a small menu, Copy and "Ask about this"; the second adds the text
  (600 characters at most) as a chip, sent as a quotation. The five-chip
  limit covers both kinds. Once a question is asked its chips move onto
  the sent message, as a screenshot does, and the input starts clean.
- Zero paid services. Keep it that way.

### Map

| Path | What |
|---|---|
| `src/pages/` | `index` (Home, which is the CV with "Read more"), `about`, `side-projects`, `contact`, `work/*` (case studies), `template` (case study template, noindex), `styleguide` (noindex), `assistant-patterns` (every block of an assistant answer, streamed through the real assistant; noindex), `agentic` (first pass of a second site, WEB-88: the assistant as the main app and the portfolio's pages in its panel; noindex, and left out of the live build by `astro.config.mjs`), `404`; `_cv` is the earlier CV page, kept out of the build (`/cv/` goes to Home through `public/_redirects`) |
| `src/data/profile.json` | his role and one-line summary, said once: page titles, descriptions, structured data; the build checks `public/llms.txt` agrees |
| `src/data/pieces.ts` | every case study: title, client, label, images, facts. One source for tiles, cards, the assistant, structured data |
| `src/data/positions.ts` | the side projects |
| `src/data/experiments.ts` | options on trial in the Experiments menu (section 3) |
| `node_modules/assistant/` | the assistant (WEB-32), its own public repo `cristianserran0/assistant` since 2026-12-24, installed from a tag like the design system, by the same steps (`npm run assistant:link` for the clone in `~/code/assistant`, `assistant:unlink` after; `npm install "assistant@git+https://github.com/cristianserran0/assistant.git#<tag>"`; the lockfile says `git+https`). It knows nothing of this site. `app/`: the chat, a React app: `main.tsx` (`mount(element, config, host)`), `config.ts` (what a site tells it), `host.ts` (what the page may do for it, and what the page gets back), `first.tsx` (the first screen, drawn at build time), `waiting.js` (looks after that screen until the app has loaded), `Assistant.tsx`, `store.ts`, `stream.ts`, `assistant.css`. `server/`: its Worker side. `ready/`: one script and one stylesheet for a page with no build; made by `npm run ready` there, before a tag. There: `npm run check`, `npm test` |
| `src/data/assistant-start.ts` | starts it here, with `assistant-site.ts` and what the page's script left ready (`assistant-host.js`, or `agentic.js`) |
| `src/data/assistant-site.ts` | this site's side of the app, the one file: the blank state's topics (also drawn by `Layout.astro`), the written answers, the cards, the icons, the links an answer may carry. The Worker's counterpart is `worker/this-site.js` |
| `public/js/assistant-host.js` | the portfolio's side of the assistant, without the chat: its button and shortcuts, what the visitor is looking at, picking parts of the page, go links, and what is typed before the app has loaded. Opening, closing, and resizing are the system's (`csds/behaviour/workspace.js`, joined with this one into a file by the build). Runs before the first paint and does not wait for the app; what shows until then is the assistant's first screen, drawn into the page at build time by its own components |
| `src/layouts/Layout.astro` | the workspace: the portfolio (nav, content), the assistant beside it, modals, scripts |
| `src/layouts/Agentic.astro`, `public/js/agentic.js`, `src/styles/agentic.css` | `/agentic/`: its workspace, its side of the assistant (as `assistant-host.js` is the portfolio's), and its own styles. A page in its panel is framed (`<html framed>`, `site-init.js`), which is why `public/_headers` lets this site frame itself |
| `src/components/` | `CvExperience`, `CvMore`, `EntryMore`, `ProjectCards`, `Logo`, `PieceHeader`, `PieceFacts`, `PieceImage`, `PieceFigure`, `WorkTiles`, `Check` (`Icon` is the system's: `csds/core/components/Icon.astro`) |
| `node_modules/csds/` | the design system (WEB-42), its own public repo `cristianserran0/design-system`; the package is `csds` (both were called `ds` until 2026-12-24, and the local clone's folder still is), installed from a tag pinned in `package.json` (`git+https`, so CI needs no keys; the lockfile must say `git+https` too, not `git+ssh`). Since 2026-12-23 it is not in this repo; paths written `csds/…` in comments and here mean inside that package. To change it: `npm run csds:link` points `node_modules/csds` at the clone in `~/code/ds` (a change there shows at once), commit and tag there (`CHANGELOG.md`, `package.json` version), push the tag, `npm run csds:unlink`, then `npm install "csds@git+https://github.com/cristianserran0/design-system.git#<tag>"` (changing the tag in `package.json` alone leaves the lockfile on the old commit), and check the lockfile's `resolved` has the new commit and starts `git+https`, not `git+ssh`. `tokens/`: every value. `behaviour/`: the scripts the system's components need (tooltip, dropdown, mode button, side menu and its travelling marker, overflow, scrollbar, header, `appearance-init`); they know nothing of this site, and are served at `/js/` beside the site's own by a small integration in `astro.config.mjs`. What belongs to this site is in `public/js/` (`site-init.js`: the assistant's open state and width, the Experiments trial). Header buttons that travel with the menu carry `data-nav-action`, the one that stays on top `data-nav-top`. `icons/`: the icon set as data (`icons.ts`: Solar, CC BY 4.0, plus nine drawings of its own; an icon is named for what it draws, with Solar's own name, never for its job: `document-text`, not `cv`), read by `Icon.astro`, the assistant's React `Icon` and the guide's script. `core/`: what any app can use (`base`, `prose`, `components/`, and `workspace/`: the apps on screen, and their navigation; the names are in its `STRUCTURE.md`). `scoped/`: built to the same rules but used by one app today (entry, work tile, the cards, the end mark, the assistant's find bar, and analytics' own parts); each file says which app in its opening comment ("Level: scoped (…)") and moves to `core/` when a second app needs it, or when Cristian decides. The system reads nothing from the apps |
| `src/styles/` | `index.css`, the one entry, which imports the system's files, the assistant's stylesheet, and the tools' in the order the cascade needs (do not reorder); `tools/` (experiments, checks, review checks, the styleguide's frames) |
| `cv/` | the CV's PDF (`public/Cristian-Serrano-CV.pdf`, the "See CV as PDF" button on Home; it opens in a new tab, never forces a download): `cv.html`, a shorter cut of the CV, two pages, written so application systems can read it (its opening comment has the rules); `cv.css`, in points; static Inter files, because a variable font goes into a PDF as drawings. `npm run cv` prints it with Chrome, and the PDF is committed |
| `csds/scripts/` | the system's checks, which find the system by where they sit: `check-tokens` (the system's folder, plus the app folders named on the command line: `node node_modules/csds/scripts/check-tokens.mjs src public/js`; it also lists tokens nothing reads, which is a report, not a failure), `check-contrast` (reads the system's colour tokens), `snapshot` (renders an app's `dist/`). With `--json` they answer as data; exit code 1 is violations, 2 is "could not run". Beside them, `csds/mcp/server.mjs` is the system's own MCP server, local and read-only (`list_components`, `get_component`, `check_snippet`): `claude mcp add csds -- node node_modules/csds/mcp/server.mjs` |
| `scripts/` | this site's own: `cv` (the CV's PDF; `check:cv`, in the build, fails when the CV's words on Home changed and the PDF was not made again), `site-index`, `logo`, `check-mcp` (the MCP server's protocol cases, against a running Worker: `node scripts/check-mcp.mjs <address>/mcp`), `check-fit` (the fit check on six roles whose gaps and strengths are known; each spends one real question), `check-a2a` (`/api/a2a`: what it refuses, and that a retry is answered once; one real question) |
| `LICENSE`, `LICENSE-content` | the code is MIT; the writing, images, and CV are all rights reserved, and logos, Inter, and the Solar icons are others' (2019-2026, from the first commit). Keep the README's licence section and these two agreeing |
| `public/_headers` | security headers and caching (CSP is strict: `style-src 'self'`) |

The CV's text is written in `src/components/CvExperience.astro` and
`CvMore.astro`, not in data; Home reads it, and `/cv/` redirects to Home. JustRelate's
general case study is `work/justrelate-head-of-design` (live since
2026-12-18, WEB-17; drawn first in Cristian's Figma file "JustRelate - Case
studies"). Its four detailed pages are kept under `src/pages/work/_justrelate/`
(the underscore keeps them out of the build) until they are written: three
hold draft text from an earlier version, with older product names than the
live page's (Audiences, Automations, Analytics), and brand refresh is only a
placeholder.

## 2. How we work

### "Ship"

"Ship" moves work ONE stage forward from wherever it is being reviewed:

1. local changes → commit and push to `alpha`
2. reviewing alpha → alpha to `beta`
3. reviewing beta → beta to `master` (Cristian says "main"; the branch is `master`)

Never skip a stage. Say which stage you took it to mean. "Ship to beta"
from local changes means both steps in order: commit and push to `alpha`,
then `alpha` to `beta`.

### What needs Cristian's confirmation

- **Anything to `master`**: it publishes the live site. Confirm even when
  he says "ship". Merge normally, not squashed (the commits should count on
  his contribution graph).
- **Finished work is committed and pushed to `alpha` without asking** (since
  2026-12-12). Beta and master need his word. Do not commit half-done work.
- Deleting or overwriting his content, and anything outward-facing.
- **Wording in `src/pages` does not change unless he asks.** Markup may.
  If a pattern needs new words, say exactly which words you added.
- His Figma files: do not edit unless he says so for that file and task.

### Commits

One commit per finished change; a merge to beta or master is one merge commit
listing what it brings. Subject: a
plain sentence fragment saying what changed, no prefix
(`CV with employer logos and Globant's clients on a line; side project cards`).
Body: a short bullet list by area. End with the Co-Authored-By line your
session is told to use.

### How he wants you to work

- **Push back like a senior.** Size solutions to the real scale (one
  author, about 18 pages). Say when something was overbuilt. Never present
  a few examples as a complete list.
- **Opinion first.** On "how about…", "should we…", "what do you think":
  give a view and a recommendation, and do not implement unasked.
- **Leave feel to him.** Do not say something "looks good" or "reads
  naturally". Report what changed, measurements (px, contrast, sizes), and
  what you did and did not verify. Objective defects are yours to flag.
- **Feel questions become experiments** (section 3), with measurements.
- **Assess holistically.** When he points at one break of a system rule,
  fix that spot, then audit the rule site-wide and report every other
  break with a recommendation. Do not fix the rest unasked.
- **Verify in a browser before reporting.** A rule that "should apply"
  has been wrong more than once (specificity, layers, selectors).
- **No explaining copy.** No line under a heading saying what the section
  is. He called that "too AI".
- **First person on pages** ("I built…"). The assistant and structured data
  speak about him and get labels through `aboutCristian()` in `pieces.ts`,
  which swaps a leading "I " for "Cristian ", so keep a label's first
  person to its first word.
- **The assistant is reactive.** It is open by default beside the page (664px and up, where both apps fit at their 320px minimums: 8 + 320 + 8 + 320 + 8; closed stays closed, kept in localStorage), but it never speaks first. It never greets, suggests or pops up on its
  own. New assistant features go behind an explicit action.
- **Before building or changing an assistant answer pattern** (a block
  an answer can hold: a table, cards, a chart, a question back), read
  the rule on the page "The assistant" in Notion (section 6). In short: a block is a design
  system component, drawn from data alone, in its own block of the
  stream, with its behaviour where two apps can use it; the assistant
  imports nothing from an app.
- Case study page design is his to iterate; do not redesign it unasked.
- **Review against UX laws.** When reviewing his design work, check it
  against Fitts's, Hick's, Jakob's, Proximity, Von Restorff, Miller's,
  Doherty Threshold, Tesler's, Postel's, Goal-Gradient, Peak-End and
  Serial Position. Flag only clear breaks, name the law, and give the
  measurement (target size in px, number of choices, response time).
  Not a checklist to recite, and not a verdict on feel.

### Reporting back

Lead with what happened. Then: what was checked and how, what was not,
anything he will notice, what is uncommitted. Plain words, short lists,
numbers over adjectives.

Before the closing report, Notion matches it (section 6): a card for what is
left open or waiting on Cristian, a decision on its page, and finished work
marked Done, with its date and what came of it. A small fix gets none of these:
its commit and changelog say it.

## 3. Conventions

### CSS contract (`src/styles/index.css` states it)

- **HTML says what things are, CSS decides how they look.** A class may
  only name what something IS (`.entry`, `.work-tile`), never a look.
- **Every value lives in `csds/tokens/`.** Outside it, rules use
  `var()` only: no colours, lengths, durations, easings, z-indexes, and no
  custom properties declared. Type only through `--type-*` text styles
  (plus `--weight-*`). No `<style>` blocks, no `style=""` (the CSP would
  block them anyway). `npm run check:tokens` enforces all of this.
- **Layers:** `tokens, reset, base, prose, layout, components`. A later
  layer wins regardless of specificity. Inside one layer, specificity and
  order still apply (this bit us: `.entry-logo:has(img)` beat `.entry-stop`).
- **Unlayered CSS beats every layer.** Experiment rules are written
  unlayered for that reason.
- Spacing: one scale, `--space-N` (N × 4px), plus a few named values.
- A text style is `--type-X` (a `font` shorthand) and `--type-X-tracking`.
  Line heights are whole pixels (`--leading-26`), never ratios.
  The shorthand resets `font-style` and `font-weight`: set those after it.
- Comments explain why, for a cold reader. Each component file opens with
  the markup it expects. Keep that current when you change markup.
- When to use a component, and when not, is `RULES` in that same opening
  comment (csds README): must or should, each with why, a number as a token,
  and the check's code in brackets where one can tell. Written once: the MCP
  server and `check_snippet` read it from there.

### Colour and type

- Text roles (three since 2026-12-16; subdued was merged into subtle): `--text-default` is the default, on `body`: paragraphs, controls, menu items, what is typed. `--text-strong` is for titles (every `h1`-`h6`, set in `base.css`) and some emphasis: a link, the chosen option, a menu item under the pointer. `--text-subtle` is what comes beside a default or after it: a second line, a caption, a hint, a label over a value, a menu's group label, a placeholder, fine print. It does not pass 4.5:1 on the strong fill, a pressed control, a warning in a drop-down, or a chosen row under the pointer in a drop-down, so it does not go there (`SUBTLE_NOT_ON` in `check-contrast.mjs`).
- Text is one base per scheme at three strengths: light is the ink `#072664` at 100 / 85 / 66%, dark is white at 95 / 80 / 52% (Cristian's values, with light subtle at 66 rather than his 65: 65 fails on the canvas at 4.43:1). Dark surfaces are fixed
  neutral levels (canvas, base, modal, dropdown, tooltip: `--bg-*`, exact greys he chose); a level one
  step lighter failed contrast, so do not nudge them without the check.
- Variable Inter (`public/fonts/inter/`), weights by role, not by size (2026-12-12, `tokens/type.css`): text 360 is what is read; ui 450 is what is pressed or operated (menu items, buttons, controls); medium 500 is a label over what it names; semibold 600 is headings, what is chosen (the current page, section, or chat, an option that is on, the title naming the one open), the primary button, and inline emphasis. Body is 16px everywhere, and so is the assistant's text; nothing is under 14px at any width, except the assistant's fine print under its input (13px, `--type-fine`).
- Page titles are 60px on every page, 44px on phones (where every step
  between 16px body and the title scales down on one curve, and nothing
  is under 14px: `tokens/type.css`, the last rule). Not smaller. (66px is
  kept as an unused size; he may return to it.)
- Accent is the vibrant blue. The site's design system is its own: do not
  describe it as derived from any Figma file.

### Patterns

- **Entry** (`components/entry.css`): logo column, then role with dates at
  the right, employer and place, then content. Used by Home and the CV.
  In the markup the dates come after employer and place; desktop places
  them back on the role's line. Phones: header beside the logo, read down.
- **Several roles at one employer** (the CV's Globant): employer header
  once, roles as `<ol class="entry-roles">`, each client's logo a 40px
  circle on a 1px line down from the employer's 48px tile. The line starts
  solid at the tile's edge and fades over 8px at each circle.
- **Logos:** `<Logo>` builds 1x/2x/3x WebP from one source in
  `src/assets/logos/` and sets priority (first tile high, rest low; none
  lazy). Source rule: the company's LinkedIn picture, saved with
  `npm run logo -- <name> "<image address>"`. LinkedIn blocks automated
  requests, so ask Cristian to paste the address (it expires; fetch it at
  once). Disney's is the one exception (a plain "D" mark). No employer:
  the site's diamond on white. Employer tiles have a subtle outline and a
  resting shadow; client circles have the shadow only.
- **Tooltips** (`csds/behaviour/tooltip.js`, `components/tooltip.css`): a control's
  `aria-label`, drawn in the top layer and placed where there is room, so no
  app cuts it. `data-tooltip="start|end|top"` is a preference, not a fix for
  clipping. `data-tooltip-text` is for a name too long to show.
- **Another site, or a file, opens in a new tab** (`target="_blank"`; the
  assistant's links do it themselves, `stream.ts`); this site's pages and
  email never do. Such a link draws its own arrow (`base.css`): never add one
  by hand.
- **Modals:** `.app-modal` wrapper with a `<dialog open>` inside, never
  `showModal()`. The script sets `hidden` and makes the rest of that app `inert`.
  All of them fade in and out (in `modal.css`). Do not empty a modal's
  content on close, or it fades out empty.
- **Case study tiles** (Home, `WorkTiles.astro`): image, title, one line; a
  plain link straight to the page.
- **A case study's header** (`PieceHeader.astro`, all from `pieces.ts`): the
  title with client, years, and reading time 4px under it; a summary of a
  paragraph or two; the facts in three columns; the image. The blocks are
  `--space-before-section` apart (64px, 40px on phones): do not tighten them.
  The client is left out where it is the title. A fact's label is 14px,
  subtle, sentence case; its value is body text.
- **Side project cards** (`ProjectCards.astro`): a plain link to the project's
  case study. A `live` in `pieces.ts` adds a ghost button ("Open the app",
  with the new-tab arrow) to that page's header.
- **Back from a case study** returns to the page it was opened from, scrolled
  where you left it, with the same "Read more" open (`public/js/back-position.js`).
  Typed address: Back goes Home.
- **The Assistant button** is always the outermost header button: rightmost in a
  bar, on top in the column (`app.css`).
- **Review checks** (drafts): a fact still to confirm is a
  `<Check id="…">question?</Check>` (`components/Check.astro`), never a
  `[CHECK]` note in the text. On the dev server Cristian answers Yes / No /
  Comment in the page; answers land in `review/answers.jsonl` (git-ignored).
  `npm run review:watch -- --all` prints them; `npm run review:watch` waits
  for the next one and exits (run it in the background to react to
  answers). Act on an answer, then remove that `<Check>` from the page. The
  built site renders no checks, and the build prints `[review] open check`
  for each one left.
- **Checks menu** (dev server only, the button with a count before
  Experiments): every open check on any page, with a link to it, plus the
  decisions that belong to no page, in `src/data/checks.ts`. Anything
  waiting on Cristian goes there as a question rather than at the end of a
  message. Delete a question once it is answered and acted on. Never ask
  for shipping or anything outward-facing there: that stays in the
  conversation.
- **Experiments menu** (flask button, not on the live site): entries in
  `src/data/experiments.ts`; styles against `[experiment-KEY="VALUE"]`,
  unlayered; token overrides at the end of a token file. First option is
  current behaviour. `?experiment=KEY:VALUE` sets one, `KEY:base` clears.
  When he picks: make the winner the rule, rerun the checks, delete the
  entry and its styles.
  One entry is a scenario, not a trial: `chats:many` fills the list of chats
  to its 20 (`many-chats.ts`), never stored.

### Accessibility

- Contrast is gated (section 4): text 4.5:1, shapes 3:1, across 2
  appearances (light and dark; since 2026-12-11 the greys are neutral and
  blue is the only accent).
- Decorative logos are `aria-hidden` with empty `alt`.
- Dialogs: focus moves in on open and returns to the opener on close;
  Escape closes; the app behind is inert.
- Reduced motion is handled once, in `tokens/effects.css`. Components do
  not add their own blocks.
- Reading order in the markup is the order to be read aloud; layout may
  move things visually.

### Things that bit us

- Unhashed scripts were once cached for a week and visitors ran stale code;
  then, served `no-cache`, all 15 were checked with the server on every page
  change. Since 2026-12-17 the build (`scripts/page-scripts.mjs`) joins the
  head's `defer` scripts from `public/js/` and `csds/behaviour/` into one file, names every script
  by its content, and writes `appearance-init.js` and `site-init.js` into the page with their
  hashes in the CSP. Any other inline script fails the build. The dev server serves
  `public/js/` as it is. A script only one page needs goes on that page or
  component, not in `Layout.astro`.
- Links fetch their page once they are on screen (`prefetch` in
  `astro.config.mjs`), and Home's tiles the case study's first image too. Not prerender: that would run the page and count a
  visit nobody made. Pages are kept for five minutes (`public/_headers`, where a
  new page outside `/work/` needs its own lines), so the click asks nothing.
- The year in the footer and on About, and "17+ years" on Home, are written by
  the build: deploy once after New Year and once after 1 June.
- The dev server can serve stale CSS after editing an imported stylesheet
  (a flash, transitions replaying). `astro.config.mjs` has a dev-only fix;
  if it still happens, restart the server. The built site is unaffected.
- Pseudo-elements are not allowed inside `:is()`; such a rule silently
  matches nothing.
- An undefined `var()` fails silently in a browser. Since csds 0.5.0 the token
  check catches it in stylesheets; a name put together in a script it cannot see.
- `scripts/site-index.mjs` strips `<template>` content. Anything rendered
  twice in the markup would otherwise be indexed twice.
- Hand-written contrast parsers gave false passes twice; the check now
  reads computed values from a real browser. Do not replace it with parsing.

## 4. Checks

Run before every commit:

```
npm run check     # tokens + contrast (CONTRAST_WORST=--text-subtle npm run check:contrast prints one text's lowest ratio on each background)
npm run build     # tokens again, the assistant's imports, the CV's PDF is current, astro build, site index, page scripts
```

Passing looks like:

```
✓ every value comes from tokens
✓ self-test: fixtures caught 14/14 violations, 0 false positives
✓ self-test: 2 appearances × 217 roles all resolved by the browser
✓ every pair passes
[build] Complete!
✓ site index: 12 pages, 64 sections -> dist/site/pages.json, dist/llms-full.txt
```

(The role, page and section counts change as the site does.)

- `check:contrast` and `snapshot` need Chrome or Chromium on the machine.
  A cloud session without one cannot run them: say so in your report, and
  do not touch colour tokens blind.
- `npm run snapshot:save` / `snapshot:compare` record how every built page
  renders (text, type, colour, boxes) regardless of markup. Use it when
  restructuring markup that must look the same: save a baseline from the
  commit before (in a git worktree, not `git stash`), then compare.
  `.snapshot.json` is not committed.
- There are no unit tests. For behaviour, drive the built site in a
  browser (`python3 -m http.server -d dist`) at 1500px and 390px, light
  and dark, and measure.

## 5. Deploys

- Cloudflare builds every branch on push. Wrangler runs `npm run build`
  itself (`build.command`), so the dashboard build command stays empty.
- `master` → live at **cristianserrano.ar**. Every other branch → a preview
  URL: `alpha-cristianserrano-ar.cristianserrano.workers.dev` and
  `beta-cristianserrano-ar.cristianserrano.workers.dev` (checked 2026-12-18).
  `/version.json` on any of them says which commit it is serving. The live
  site no longer answers on its own `workers.dev` address.
- Previews do not inherit bindings; the `previews` block in
  `wrangler.jsonc` declares the AI, rate limit and database again for them.
  Previews write to their own database (`cristianserrano-ar-preview`), so
  testing never counts as a visit; their `/analytics/` stays closed.
- **Database:** D1 `cristianserrano-ar` (live) and
  `cristianserrano-ar-preview`, tables in `migrations/`. A new migration
  goes to the live one with `npm run db:migrate`, **before** the merge to master that needs it (a column
  added first leaves the old code working). The preview one is only in
  the `previews` block, which `wrangler d1` can't see: apply it with a
  temporary config naming that database (`-c`). A cron trigger every day
  deletes records older than three months (`forget()`), because
  `/privacy/` says so; change both together. Locally: `wrangler dev
  --test-scheduled`, then open `/cdn-cgi/handler/scheduled`.
- **Secret:** `VISIT_SALT` on the live Worker (`wrangler secret put`).
  Changing it splits visits across the change; that's all.
- **Access:** Zero Trust free plan, team `old-term-d414`, one self-hosted
  application on `cristianserrano.ar/analytics` and `/api/analytics`, allowing only
  Cristian's email (one-time PIN). Its team and audience tag are `vars` in
  `wrangler.jsonc`; the Worker checks Access's token against them as well.
  Keep the App Launcher off: its custom-domain option refuses public
  hostnames and blocks saving.
- `npm run dev` is the site at `localhost:4321`. `npm run dev:worker`
  adds `/api/*` locally with a canned answer and a local database
  (`npm run db:local` first), no Cloudflare login; there `/analytics/` opens
  without Access.
- `npm run dev:claude` is the same with a real answer: the assistant on
  `localhost:8787` answered by the `claude` command, on Cristian's own plan
  (`scripts/with-claude.mjs`, `worker/with-claude.js`; no part of a deploy).
  For trying a conversation without the free allowance. It is held to a small
  model, no thinking, and the live model's length, but it is not Llama: how
  good an answer is has to be asked on a preview.

Known issues:

- A preview deploy once failed with "asset upload failed: unknown API
  error". Pushing again fixed it.
- For about a minute after a deploy Cloudflare mixes the old and the new
  version (a 404 on a new page, or the old HTML). Wait and retry before
  suspecting the build.
- Workers AI retires models. If the assistant stops answering, check the
  Worker's logs and the model list, then change `MODEL` in
  `worker/this-site.js` (the comment there records how the current one was chosen).
- The repo was renamed to `cristianserran0/cristianserrano.ar`; the local
  clone is `~/code/cristianserrano.ar` since 2026-12-25, outside iCloud, which
  left "name 2" copies of files in the old one (`~/Documents/GitHub`). GitHub Pages is retired.

## 6. Open items

Work on this site, the assistant, the design system, and Dibs (a separate
app) is kept in Notion since 2026-12-29, not here: the page "Portfolio work"
in Cristian's workspace, through the Notion MCP server. It has three parts.

- **Board:** cards by status (Idea, To do, Doing, Waiting on you, Done,
  Dropped) and area. Look for a card before starting something; update it
  before making a new one. One card per piece of work, not per step. It is
  also the registry: a finished card stays, with the date in "Closed" and what
  was done, decided, and left.
- **Decisions:** one page per topic ("Colour and tokens", "The assistant"):
  what was decided and why, and what was considered and not chosen. Corrected
  in place, never a log. Read the page before working on its topic.
- **Work done:** a summary of the time in Linear, up to 2026-12-29, with a
  file of all 104 issues in full. Nothing new goes there.

`WEB-n` in the code, the commits, and this file is an issue in Linear, team
**Website**, where the work was tracked until then. They are kept there to be
read (MCP server `linear`); no new ones are made. His job search stays in
Linear and is not site work.

Deliberately left out:

- No "Next piece" anywhere, and no tours in the assistant.
- No "All work" links; no full timeline line through every employer.
- No lazy-loading of logos.
- Unused files kept on purpose: `src/assets/logos/fox.jpg`,
  `workshop-1b.jpg`; the 66px type size; `src/assets/work/this-site/hero.png`
  (the previous This site hero, kept for the archive).

## 7. From the previous session's notes

- Cristian is a designer and judges visual results himself; he reads
  measurements and screenshots, and types fast with typos. Read for intent.
- When he pastes an image address for a logo, he means "use this".
- He prefers one question at a time, and only when the answer changes
  what you do. Otherwise pick the sensible default and say which.
- Treat his details as private. Never send his name, email or project
  details to outside services.
