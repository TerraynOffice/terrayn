import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import rehypeTerrayn from './src/lib/rehype-terrayn.mjs';
import fs from 'node:fs';
import path from 'node:path';

// lastmod for the sitemap: a page's updated/published date (frontmatter first, then src/data/posts.json).
// Pages without a date get no lastmod rather than a misleading build date.
const LASTMOD = {};
const posts = JSON.parse(fs.readFileSync('src/data/posts.json', 'utf8'));
for (const [slug, m] of Object.entries(posts)) if (m.updated || m.published) LASTMOD[slug] = m.updated || m.published;
const walk = (d) => fs.readdirSync(d).forEach((f) => {
  const p = path.join(d, f);
  if (fs.statSync(p).isDirectory()) return walk(p);
  if (!p.endsWith('.md')) return;
  const fm = (fs.readFileSync(p, 'utf8').match(/^---\n([\s\S]*?)\n---/) || [])[1] || '';
  const slug = (fm.match(/^slug:\s*(\S+)/m) || [])[1];
  const date = (fm.match(/^updated:\s*['"]?([\d-]{10})/m) || fm.match(/^published:\s*['"]?([\d-]{10})/m) || [])[1];
  if (slug && date) LASTMOD[slug] = date;
});
walk('src/content/pages');

// Static output for Cloudflare Pages. Trailing-slash URLs match the WordPress site (handoff §2.3).
export default defineConfig({
  site: 'https://www.terrayn.com',
  trailingSlash: 'always',
  build: { format: 'directory' },
  output: 'static',
  integrations: [
    sitemap({
      filter: (page) => !/\/404\/?$/.test(page),
      serialize(item) {
        const slug = new URL(item.url).pathname;
        if (LASTMOD[slug]) item.lastmod = new Date(LASTMOD[slug] + 'T12:00:00Z').toISOString();
        return item;
      },
    }),
  ],
  markdown: {
    rehypePlugins: [rehypeTerrayn],
    smartypants: true,
  },
});
