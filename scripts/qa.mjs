#!/usr/bin/env node
// QA gate for the built site (dist/). Usage: node scripts/qa.mjs [--strict]
// --strict also fails on any [TODO left in the output (use for production builds).
import fs from 'node:fs';
import path from 'node:path';

const DIST = path.resolve('dist');
const STRICT = process.argv.includes('--strict');
const CAL = '/strategy-session/';
const BANNED = ['leadconnectorhq', 'gohighlevel', 'msgsndr', 'hubspot', 'hs-meeting', 'jack-shirk', 'trevor-shirk',
  'intro-call-q3-2024', 'kevin-haller-personal-calendar'];
// Local lane pages. The five B.2 generic-SEO posts keep their original body (content brief B.2), so only
// their added "For local businesses" block is checked.
const LOCAL_PAGES = ['/industries/local-growth-stage-businesses/', '/lsa-ads/'];
const B2_POSTS = ['/why-clicks-actually-matter/', '/boost-seo-community-content-tips/',
  '/unlocking-the-power-of-seo-content-our-small-business-growth-guide/', '/how-to-write-blogs-for-seo/',
  '/why-your-google-business-profile-is-your-biggest-asset/'];
// The local industry page links to the cannabis lane and tells the proving-ground story (handoff exemption).
const LOCAL_EXEMPT = { '/industries/local-growth-stage-businesses/': 6 };
const SKIP = new Set(['/404.html']);
// Industry-agnostic pages (Kevin, Dec 2 2026): cannabis lives on its own industry page, case studies, and posts.
// Links to the cannabis page and testimonial attributions don't count; the homepage keeps one
// "dispensary marketing company" sentence to hold that ranking, plus the live
// "Two kinds of hard" card for cannabis (Kevin, Dec 2 2026).
const AGNOSTIC = { '/': 8, '/services/': 0, '/industries/': 3, // hub keeps the one card that is the door to the cannabis page
  '/strategy-session/': 0, '/faq/': 0, '/who-we-are/': 0,
  '/contact/': 0, '/pricing/': 0, '/careers/': 0 };

const errors = [], warnings = [];
const err = (p, m) => errors.push(`${p}  ${m}`);
const warn = (p, m) => warnings.push(`${p}  ${m}`);

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) walk(f, out); else out.push(f);
  }
  return out;
}
const files = walk(DIST);
const html = files.filter(f => f.endsWith('.html'));
const urlOf = f => { const r = '/' + path.relative(DIST, f).split(path.sep).join('/'); return r.endsWith('/index.html') ? r.slice(0, -10) : r; };
const pages = new Set(html.map(urlOf));

// Redirects
const redirects = new Map();
const rtext = fs.readFileSync(path.join(DIST, '_redirects'), 'utf8');
for (const line of rtext.split('\n')) {
  const t = line.trim(); if (!t || t.startsWith('#')) continue;
  const [from, to, code] = t.split(/\s+/);
  redirects.set(from, to);
  // 302 only for case studies, parked until they are rebuilt (Kevin, Dec 2 2026).
  if (code !== '301' && !(code === '302' && from.startsWith('/case-studies'))) err('_redirects', `${from} uses ${code}, expected 301`);
}
for (const [from, to] of redirects) {
  if (!pages.has(to) && !(/\.xml$/.test(to) && fs.existsSync(path.join(DIST, to)))) err('_redirects', `${from} -> ${to}: target is not a built page`);
  if (redirects.has(to)) err('_redirects', `${from} -> ${to}: chain (target redirects again)`);
  if (pages.has(from)) err('_redirects', `${from} is both a page and a redirect source`);
}
const ruleCount = [...redirects.keys()].filter(k => k.endsWith('/') || k === '/home').length;

const strip = s => s.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/g, ' ');
const decode = s => s.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
let todoTotal = 0; const todoPages = [];

for (const f of html) {
  const u = urlOf(f); if (SKIP.has(u)) continue;
  const s = fs.readFileSync(f, 'utf8');
  const lower = s.toLowerCase();
  // The HighLevel partner card links to its site (Kevin, Dec 3 2026); old GHL embeds stay banned.
  const scan = lower.replaceAll('href="https://www.gohighlevel.com/"', '');
  for (const b of BANNED) if (scan.includes(b)) err(u, `banned string: ${b}`);
  if (/href="#"/.test(s)) err(u, 'dead href="#" link');
  if (/\bGMB\b/.test(strip(s))) err(u, 'uses "GMB"');
  if (/Hyperlocal|HyperLOCAL/.test(strip(s))) err(u, 'HyperLocal spelled wrong');
  if (/—/.test(strip(s))) warn(u, 'em dash in copy');
  const todos = (s.match(/\[(IMAGE )?TODO/g) || []).length;
  if (todos) { todoTotal += todos; todoPages.push(`${u} (${todos})`); }
  if (u === '/sitemap/') continue;
  const isPage = !/noindex/.test(s.match(/<meta name="robots"[^>]*>/)?.[0] || '');
  const h1 = (s.match(/<h1[\s>]/g) || []).length;
  if (h1 !== 1) err(u, `${h1} H1 tags`);
  const title = decode(s.match(/<title>([\s\S]*?)<\/title>/)?.[1] || '');
  if (!title) err(u, 'missing <title>'); else if (title.length > 60) err(u, `title ${title.length} chars`);
  const desc = decode(s.match(/<meta name="description" content="([^"]*)"/)?.[1] || '');
  if (!desc) err(u, 'missing meta description'); else if (desc.length > 155) err(u, `description ${desc.length} chars`);
  const cal = s.split(`href="${CAL}"`).length - 1 + (u === CAL ? s.split('href="#pick-a-time"').length - 1 : 0);
  // /careers/ buttons email Kevin instead (Dec 2 2026); the header CTA still books a call.
  const calMin = u === '/careers/' ? 1 : 2;
  if (cal < calMin) err(u, `${cal} calendar CTA links (need ${calMin}+)`);
  if (!/<link rel="canonical" href="https:\/\/www\.terrayn\.com/.test(s)) err(u, 'missing canonical');
  // Internal links
  for (const m of s.matchAll(/href="(\/[^"#?]*)(?:[#?][^"]*)?"/g)) {
    let h = m[1];
    if (/\.(png|webp|svg|ico|jpg|xml|css|js|txt)$/.test(h)) { if (!fs.existsSync(path.join(DIST, h))) err(u, `missing asset ${h}`); continue; }
    if (!h.endsWith('/')) h += '/';
    if (!pages.has(h)) err(u, `broken internal link ${m[1]}${redirects.has(h) ? ' (redirect source; link the target)' : ''}`);
  }
  for (const m of s.matchAll(/src="(\/[^"]+)"/g)) if (!fs.existsSync(path.join(DIST, decodeURI(m[1])))) err(u, `missing image ${m[1]}`);
  // Local lane word check
  if (LOCAL_PAGES.includes(u)) {
    const main = strip(s.match(/<main[\s\S]*?<\/main>/)?.[0] || '');
    const hits = (main.match(/dispensar(y|ies)|cannabis/gi) || []).length;
    const allowed = LOCAL_EXEMPT[u] || 0;
    if (hits > allowed) err(u, `${hits} dispensary/cannabis mentions on a Local page (allowed ${allowed})`);
  }
  const agn = u.startsWith('/services/') ? 0 : AGNOSTIC[u];
  if (agn !== undefined && agn >= 0) {
    let main = s.match(/<main[\s\S]*?<\/main>/)?.[0] || '';
    main = main.replace(/<blockquote[\s\S]*?<\/blockquote>/g, ' ').replace(/<figure class="quote[\s\S]*?<\/figure>/g, ' ')
      .replace(/<a [^>]*href="\/industries\/cannabis-regulated-brands\/"[^>]*>[\s\S]*?<\/a>/g, ' ');
    const hits = (strip(main).match(/dispensar(y|ies)|cannabis|marijuana/gi) || []).length;
    if (hits > agn) err(u, `${hits} cannabis/dispensary mentions on an industry-agnostic page (allowed ${agn})`);
  }
  if (B2_POSTS.includes(u)) {
    const block = s.match(/id="for-local-businesses"[\s\S]*?<\/section>/)?.[0];
    if (!block) err(u, 'missing "For local businesses" block');
    else if (/dispensar|cannabis/i.test(strip(block))) err(u, 'Local block mentions dispensary/cannabis');
  }
}

// Homepage phrase
const home = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
const hTitle = home.match(/<title>([\s\S]*?)<\/title>/)[1];
if (!/dispensary marketing company/i.test(hTitle)) err('/', 'title lacks "dispensary marketing company"');
if (!/dispensary marketing company/i.test(strip(home.match(/<main[\s\S]*?<\/main>/)[0]))) err('/', 'body lacks "dispensary marketing company"');

if (STRICT && todoTotal) err('build', `${todoTotal} TODO markers remain`);

console.log(`Pages checked: ${pages.size}  Redirect rules: ${redirects.size} lines (${ruleCount} with trailing slash)`);
console.log(`TODO markers: ${todoTotal} on ${todoPages.length} pages`);
if (warnings.length) console.log(`\nWarnings (${warnings.length}):\n  ` + warnings.join('\n  '));
if (errors.length) { console.log(`\nErrors (${errors.length}):\n  ` + errors.join('\n  ')); process.exit(1); }
console.log('\nQA passed' + (STRICT ? ' (strict)' : ''));
