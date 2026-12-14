import fs from 'node:fs';
import path from 'node:path';

let POSTS = {};
try { POSTS = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'src/data/posts.json'), 'utf8')); } catch { POSTS = {}; }

// Which lane a page belongs to decides the CTA lines (content brief §2.5)
// and which pages may link to which (content brief §3.5 rule 6).

export const CANNABIS_SLUGS = new Set([
  '/industries/cannabis-regulated-brands/',
  // Case studies for cannabis clients (Dec 8 2026). The /case-studies/ hub is mixed, so it is general.
  '/case-studies/organic-seo-bud-and-honey/',
  '/case-studies/content-marketing-key-cannabis/',
  '/case-studies/sms-loyalty-key-cannabis/',
]);

// Generic SEO posts that speak to local businesses (content brief Appendix B.2).
export const GENERAL_POSTS = new Set([
  '/why-clicks-actually-matter/',
  '/boost-seo-community-content-tips/',
  '/unlocking-the-power-of-seo-content-our-small-business-growth-guide/',
  '/how-to-write-blogs-for-seo/',
  '/why-your-google-business-profile-is-your-biggest-asset/',
]);

export const LOCAL_SLUGS = new Set([
  '/industries/local-growth-stage-businesses/',
  '/lsa-ads/',
  '/case-studies/hyperlocal-big-buck-sport-shop/',
  '/case-studies/ecommerce-big-buck-sport-shop/',
  '/case-studies/paid-advertising-vets-junk-removal/',
  '/case-studies/reputation-management-k9-nanni/',
]);

const CORE = /^\/(services|industries|strategy-session|contact|faq|blog|who-we-are|partners|pricing|careers|privacy-policy|terms-conditions|earnings-disclaimer|sitemap)?\/?/;

/** @returns {'cannabis'|'local'|'general'} */
export function laneFor(slug, schema) {
  if (CANNABIS_SLUGS.has(slug)) return 'cannabis';
  if (LOCAL_SLUGS.has(slug)) return 'local';
  if (GENERAL_POSTS.has(slug)) return 'local';
  if (slug === '/' || slug.startsWith('/services/') || slug.startsWith('/industries/')) return 'general';
  if (POSTS[slug]?.lane === 'cannabis') return 'cannabis';
  if (POSTS[slug]?.lane === 'general') return 'local';
  // New posts and landers (Phase 2) are Local & Growth-Stage only (content brief §5).
  if (schema === 'Article') return 'local';
  return 'general';
}

export function isPost(slug, schema) {
  return schema === 'Article' && !slug.startsWith('/case-studies/');
}

// CTA copy library (content brief §2.5). Lines above the button, by placement and lane.
export const CTA_LINES = {
  hero: {
    local: 'Find out where your business stands in local search. Free, no obligation.',
    cannabis: "See where your stores stand in local search and what we'd fix first.",
    general: 'Find out where your business stands in local search. Free, no obligation.',
  },
  mid: {
    local: "Want this for your business? We'll show you what we'd do first.",
    cannabis: "Want this for your stores? We'll show you what we'd do first.",
    general: "Want this for your business? We'll show you what we'd do first.",
  },
  end: {
    local: "Ready to grow? Let's find out.",
    cannabis: "Ready to lead your local market? Let's find out.",
    general: "Ready to grow? Let's find out.",
  },
  blogInline: {
    local: "Not sure where to start? Book a call and we'll look at your Google Business Profile with you.",
    cannabis: "Not sure where to start? Book a call and we'll review your local search position.",
    general: "Not sure where to start? Book a call and we'll look at your Google Business Profile with you.",
  },
  blogEnd: {
    local: 'Get a plan you can act on this week.',
    cannabis: 'Get a plan you can act on this week.',
    general: 'Get a plan you can act on this week.',
  },
};

/** Lane shown on the blog index: 'cannabis', 'general' (B.2 posts) or 'local' (Phase 2). */
export function postLane(slug) {
  return POSTS[slug]?.lane || 'local';
}
export function postMeta(slug) {
  return POSTS[slug] || {};
}

// Scheduled publishing (Dec 2026). A post whose `published` date in src/data/posts.json is later than
// today (Pacific time) is left out of the build: no page, no blog card, no related link, no sitemap entry,
// and links to it from other posts render as plain text until it goes live. A daily rebuild publishes it.
// BUILD_DATE=YYYY-MM-DD overrides "today" (preview a future day); SHOW_SCHEDULED=1 builds everything.
export function buildDate() {
  return process.env.BUILD_DATE || new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new Date());
}
export function isScheduled(slug) {
  if (process.env.SHOW_SCHEDULED) return false;
  const p = POSTS[slug]?.published;
  return !!p && p > buildDate();
}
