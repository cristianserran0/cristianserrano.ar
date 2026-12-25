# cristianserrano.ar

The portfolio of Cristian Serrano, a product designer: <https://cristianserrano.ar>.
The site is also a piece of the portfolio, so its design system, code, and AI assistant are meant to be read.

- **Pages:** Astro, static output. Small vanilla scripts, no framework on the pages.
- **Design system:** [`cristianserran0/design-system`](https://github.com/cristianserran0/design-system), installed from a tag. Every value is a token in its `tokens/`, and the build fails if a stylesheet uses anything else.
- **Assistant:** [`cristianserran0/assistant`](https://github.com/cristianserran0/assistant), installed from a tag: a React app and its Worker side, which know nothing of this site. It answers from the site's own text.
- **Worker:** `worker/` on Cloudflare. It serves the files and runs `/api/*` and `/mcp`.
- **Analytics:** private, cookie-free, in Cloudflare D1, behind Cloudflare Access. No third-party analytics.
- **Cost:** nothing. Everything runs on free plans.

```
npm install
npm run dev        # the site, at localhost:4321
npm run check      # tokens and contrast
npm run build      # the checks, then the site into dist/
```

## Licence

The code is MIT (`LICENSE`). The writing, images, and CV are not: all rights reserved (`LICENSE-content`). Company logos belong to their owners, Inter is under the SIL Open Font License, and the icons are Solar under CC BY 4.0.

Built with Claude Code: Cristian decides and directs, Claude Code writes most of the code, and how they work together is written in [CLAUDE.md](CLAUDE.md).
