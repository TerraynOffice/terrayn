import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { CALENDAR_URL } from './config/site';

// Frontmatter contract from the rebuild handoff §3.1 / content brief §3.2.
// One collection for every page type; the template is picked from `schema` and the slug.
const slug = z
  .string()
  .regex(/^\/([a-z0-9-]+\/)*$/, 'slug must be lowercase with a leading and trailing slash');

const pages = defineCollection({
  loader: glob({
    pattern: '**/*.md',
    base: './src/content/pages',
    // Use the file path as the id; routing comes from the `slug` field.
    generateId: ({ entry }) => entry.replace(/\.md$/, ''),
  }),
  schema: z
    .object({
      slug,
      legacy_urls: z.array(z.string()).default([]),
      redirects_from: z.array(z.string()).default([]),
      meta_title: z.string().max(60, 'meta_title must be 60 characters or fewer'),
      meta_description: z.string().max(155, 'meta_description must be 155 characters or fewer'),
      canonical: z.string().url(),
      schema: z.enum(['WebPage', 'Article', 'Service', 'FAQPage', 'AboutPage', 'CollectionPage', 'ContactPage']),
      faq_json_ld: z.boolean().default(false),
      primary_keyword: z.string(),
      primary_keyword_volume: z.number().optional(),
      primary_keyword_kd: z.number().optional(),
      internal_links: z.array(z.object({ path: z.string(), anchor: z.string() })).default([]),
      cta_block: z.object({
        primary_url: z.literal(CALENDAR_URL),
        primary_label: z.string(),
        embed_on: z.string(),
      }),
      // Optional, supported for future drop-ins (handoff §3.4 mentions an optional hero image).
      // Existing posts keep these in src/data/posts.json so their frontmatter stays to the contract.
      published: z.coerce.date().optional(),
      updated: z.coerce.date().optional(),
      hero_image: z.string().optional(),
      hero_alt: z.string().optional(),
      noindex: z.boolean().optional(),
    })
    .strict()
    .superRefine((d, ctx) => {
      const expected = 'https://www.terrayn.com' + d.slug;
      if (d.canonical !== expected) {
        ctx.addIssue({ code: 'custom', message: `canonical must be ${expected}` });
      }
    }),
});

export const collections = { pages };
