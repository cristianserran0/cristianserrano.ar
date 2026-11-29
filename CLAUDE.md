# CLAUDE.md

Handover for any Claude session working on this repo. Written 2026-11-28
from a long local session; where something was not verified it says so.

## 1. What this is

Cristian Serrano's portfolio (he is a product designer; the audience is
hiring managers). The site itself is a portfolio piece: its design system,
its code and its AI guide are part of what is being shown.

- **Astro**, static output (`dist/`). No framework components, no client
  framework: plain `.astro` pages and small vanilla scripts in `public/js/`.
- **Cloudflare Worker** (`wrangler.jsonc`, `worker/index.js`) serves the
  static files. Only `POST /api/ask` runs code.
- **The Guide**: an assistant panel on every page (`public/js/assistant.js`,
  `guide-ai.js`, `styles/components/assistant.css`). Scripted answers work
  offline; typed questions go to `/api/ask`, which calls Workers AI (free
  plan, rate-limited, never billed). The Worker knows what the visitor is
  reading from `dist/guide/pages.json`, built by `scripts/guide-index.mjs`
  after each build. `public/llms.txt` is the guide's knowledge about Cristian.
- Zero paid services. Keep it that way.

### Map

| Path | What |
|---|---|
| `src/pages/` | `index` (Home), `cv`, `about`, `contact`, `work/*` (case studies), `template` (case study template, noindex), `styleguide` (noindex), `404` |
| `src/data/pieces.ts` | every case study: title, client, label, images, facts. One source for tiles, cards, the guide, structured data |
| `src/data/positions.ts` | Home's employers and side projects |
| `src/data/experiments.ts` | options on trial in the Experiments menu (section 3) |
| `src/layouts/Layout.astro` | the shell: side menu / top bar, guide panel, modals, scripts |
| `src/components/` | `Logo`, `PieceHeader`, `PieceFacts`, `PieceImage`, `WorkTiles`, `Icon` |
| `src/styles/` | `index.css` is the one entry; `tokens/`, `base`, `prose`, `layout`, `shell`, `components/*` |
| `scripts/` | `check-tokens`, `check-contrast`, `snapshot`, `guide-index`, `logo` |
| `public/_headers` | security headers and caching (CSP is strict: `style-src 'self'`) |

The CV page's text is written in `src/pages/cv.astro` itself, not in data.
Four draft pages under `src/pages/work/justrelate/` are kept but listed
nowhere; JustRelate shows one case study for now.

## 2. How we work

### "Ship"

"Ship" moves work ONE stage forward from wherever it is being reviewed:

1. local changes → commit and push to `alpha`
2. reviewing alpha → alpha to `beta`
3. reviewing beta → beta to `master` (Cristian says "main"; the branch is `master`)

Never skip a stage. Say which stage you took it to mean. `beta` has not
moved since 2026-10-17 and is far behind `alpha`.

### What needs Cristian's confirmation

- **Anything to `master`**: it publishes the live site. Confirm even when
  he says "ship". Merge normally, not squashed (the commits should count on
  his contribution graph).
- **Commit or push only when he asks.** Do not commit as you go.
- Deleting or overwriting his content, and anything outward-facing.
- **Wording in `src/pages` does not change unless he asks.** Markup may.
  If a pattern needs new words, say exactly which words you added.
- His Figma files: do not edit unless he says so for that file and task.

### Commits

One commit per "ship", covering everything since the last. Subject: a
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
- **First person on pages** ("I built…"). The guide and structured data
  speak about him and get labels through `aboutCristian()` in `pieces.ts`,
  which swaps a leading "I " for "Cristian ", so keep a label's first
  person to its first word.
- **The guide is reactive.** It never greets, suggests or pops up on its
  own. New guide features go behind an explicit action.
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

## 3. Conventions

### CSS contract (`src/styles/index.css` states it)

- **HTML says what things are, CSS decides how they look.** A class may
  only name what something IS (`.entry`, `.work-tile`), never a look.
- **Every value lives in `src/styles/tokens/`.** Outside it, rules use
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
  The shorthand resets `font-style` and `font-weight`: set those after it.
- Comments explain why, for a cold reader. Each component file opens with
  the markup it expects. Keep that current when you change markup.

### Colour and type

- Text roles: a LABEL naming what follows is secondary; the content or
  decision itself is primary; hints and fine print are tertiary.
- Dark mode text is white at 95 / 80 / 65% alpha. Dark surfaces are fixed
  neutral levels (canvas, surface, raised, overlay, tooltip); a level one
  step lighter failed contrast, so do not nudge them without the check.
- Variable Inter (`public/fonts/inter/`), weights chosen per size so stems
  match: 18px→295, 16px→330, 14px→380. Body is 16px, 14px on phones.
- Page titles are 60px on every page. Not smaller. (66px is kept as an
  unused size; he may return to it.)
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
- **Modals:** `.panel-modal` wrapper with a `<dialog open>` inside, never
  `showModal()`. The script sets `hidden` and makes the panel `inert`.
  All of them fade in and out (in `modal.css`). Do not empty a modal's
  content on close, or it fades out empty.
- **Cards that open** (case tiles, side projects): a plain link that also
  opens a summary dialog (`public/js/piece-card.js`). Without script, or
  in a new tab, it goes straight to the target.
- **Experiments menu** (flask button, not on the live site): entries in
  `src/data/experiments.ts`; styles against `[experiment-KEY="VALUE"]`,
  unlayered; token overrides at the end of a token file. First option is
  current behaviour. `?experiment=KEY:VALUE` sets one, `KEY:base` clears.
  When he picks: make the winner the rule, rerun the checks, delete the
  entry and its styles.

### Accessibility

- Contrast is gated (section 4): text 4.5:1, shapes 3:1, across 48
  appearances (2 schemes × 3 contrast levels × 8 accents).
- Decorative logos are `aria-hidden` with empty `alt`.
- Dialogs: focus moves in on open and returns to the opener on close;
  Escape closes; the panel behind is inert.
- Reduced motion is handled once, in `tokens/effects.css`. Components do
  not add their own blocks.
- Reading order in the markup is the order to be read aloud; layout may
  move things visually.

### Things that bit us

- `/js/*` is served `no-cache` on purpose: unhashed scripts were once
  cached for a week and visitors ran stale code.
- The dev server can serve stale CSS after editing an imported stylesheet
  (a flash, transitions replaying). `astro.config.mjs` has a dev-only fix;
  if it still happens, restart the server. The built site is unaffected.
- Pseudo-elements are not allowed inside `:is()`; such a rule silently
  matches nothing.
- An undefined `var()` passes the token check. Grep after removing a token.
- `scripts/guide-index.mjs` strips `<template>` content. Anything rendered
  twice in the markup would otherwise be indexed twice.
- Hand-written contrast parsers gave false passes twice; the check now
  reads computed values from a real browser. Do not replace it with parsing.

## 4. Checks

Run before every commit:

```
npm run check     # tokens + contrast
npm run build     # tokens again, astro build, guide index
```

Passing looks like:

```
✓ every value comes from tokens
✓ self-test: 48 appearances × 188 roles all resolved by the browser
✓ every pair passes
[build] Complete!
✓ guide index: 11 pages, 47 sections -> dist/guide/pages.json, dist/llms-full.txt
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
  URL. Alpha's was last recorded as
  `alpha-cristianserrano-ar.cristianserrano.workers.dev` (not re-verified
  on 2026-11-28; confirm in the Cloudflare dashboard).
- Previews do not inherit bindings; the `previews` block in
  `wrangler.jsonc` declares the AI and rate limit again for them.
- `npm run dev` is the site at `localhost:4321`. `npm run dev:worker`
  adds `/api/ask` locally with a canned answer, no Cloudflare login.

Known issues:

- A preview deploy once failed with "asset upload failed: unknown API
  error". Pushing again fixed it.
- Workers AI retires models. If the guide stops answering, check the
  Worker's logs and the model list, then change `MODEL` in
  `worker/index.js` (the comment there records how the current one was chosen).
- The repo was renamed to `cristianserran0/cristianserrano.ar`; a local
  clone may still be in a folder with the old name. GitHub Pages is retired.

## 6. Open items

Unfinished:

- **Responsive type scale.** Lead 18→16 and a smaller page title on
  phones were discussed; nothing built.
- **Dark mode logo tiles.** White tiles are the brightest thing in their
  column and the shadow does not show. He said it works "but is not
  ideal". Two fixes were named (dim the tiles, or a faint light outline).
- **CV, Education section** still has the old look (no tiles), unlike
  Experience above it.
- **Home "Details"**: a toggle per position showing the CV's bullets above
  the case study cards. Parked by him. It needs the jobs moved into one
  shared record first (today they are written in `cv.astro`).
- **PDFs.** The site offers a 2024 CV PDF (`public/etc/`). He wants two
  downloads, a long one-page version and a print version; he exports them
  from Figma.
- **His Figma CV** has a copy with the logo column and three A4 print
  frames, but Globant there is still in the old layout and says
  "Globant + Disney, FOX Play". Ask him for the file link.

Deliberately left out:

- No "Next piece" anywhere (removed from pages and from the guide).
- No "All work" links; no full timeline line through every employer.
- No lazy-loading of logos.
- Unused files kept on purpose: `src/assets/logos/fox.jpg`,
  `workshop-1b.jpg`; the 66px type size.

His to decide or write:

- **Small labels** style: the one entry left in the Experiments menu
  (bold capitals 13px, medium 13px, or regular 14px). He dislikes
  all-caps bold labels.
- **Content**: the JustRelate CV entry and the career summary differ
  between his Figma CV and the site; the this-site case study text (the
  gallery idea framed as explored and fell short); About page intro; a
  cover image for the JustRelate case study; "Summary coming soon"
  placeholders. Drafts in `positions.ts` (`line`, `what`) are marked as
  drafts for him to rewrite.
- **The simulator** side project has no year and no screenshot.
- When to merge `alpha` onward.

## 7. From the previous session's notes

- Cristian is a designer and judges visual results himself; he reads
  measurements and screenshots, and types fast with typos. Read for intent.
- When he pastes an image address for a logo, he means "use this".
- He prefers one question at a time, and only when the answer changes
  what you do. Otherwise pick the sensible default and say which.
- Treat his details as private. Never send his name, email or project
  details to outside services.
