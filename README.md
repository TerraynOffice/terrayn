# terrayn.com

Static rebuild of terrayn.com with Astro, deployed on Cloudflare Pages.

## Commands

| Command | What it does |
| --- | --- |
| `npm install` | Install dependencies |
| `npm run dev` | Local dev server |
| `npm run build` | Build to `dist/` and run QA (TODO markers allowed). Use for preview deploys. |
| `npm run build:prod` | Build and run QA in strict mode. Fails if any `[TODO` remains. Use for production. |
| `npm run qa` | Run QA against an existing `dist/` |

## Cloudflare Pages

- Framework preset: Astro
- Build command: `npm run build:prod` for production, `npm run build` for preview branches
- Output directory: `dist`
- Node version: 20 or later
- `public/_redirects` holds the 301s; `public/_headers` sets caching and security headers.

## Content

Every page is one Markdown file in `src/content/pages/`, with frontmatter checked by the schema in `src/content.config.ts` (title 60 characters max, description 155 max, canonical must match the slug, CTA must be the Google Calendar link).

Write plain Markdown. `src/lib/rehype-terrayn.mjs` turns it into the page layout:

- A short line before the `# H1` becomes the eyebrow; the H1 block becomes the hero.
- Each `##` becomes a section. `###` items inside a section become cards.
- A list of `**number** label` items becomes a stat strip.
- Blockquotes become testimonial cards. A paragraph of only images becomes a logo strip.
- A paragraph of only links becomes a button row; the calendar link is the primary button.
- A `## FAQs` section with `###` questions feeds the FAQPage schema when `faq_json_ld: true`.

Site-wide settings (calendar URL, contact details, nav, footer, GTM) are in `src/config/site.ts`. Post dates, images, and lanes are in `src/data/posts.json`.

## QA (`scripts/qa.mjs`)

Checks banned strings (old GHL/HubSpot links), dead `#` links, one H1 per page, title and description lengths, at least two calendar CTAs per page, canonicals, internal links and images, redirect targets and chains, no dispensary or cannabis copy on Local pages, and the homepage "dispensary marketing company" phrase.

Open items are in `TODO-KEVIN.md`.
