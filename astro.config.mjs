import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import rehypeTerrayn from './src/lib/rehype-terrayn.mjs';

// Static output for Cloudflare Pages. Trailing-slash URLs match the WordPress site (handoff §2.3).
export default defineConfig({
  site: 'https://www.terrayn.com',
  trailingSlash: 'always',
  build: { format: 'directory' },
  output: 'static',
  integrations: [
    sitemap({
      filter: (page) => !/\/404\/?$/.test(page),
    }),
  ],
  markdown: {
    rehypePlugins: [rehypeTerrayn],
    smartypants: true,
  },
});
