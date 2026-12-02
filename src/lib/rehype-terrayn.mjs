// Turns plain drop-in Markdown into the Terrayn page layout, so content files need
// no special markup (handoff §3: "zero manual reformatting").
//
// Conventions it recognises:
//   - A short paragraph directly before the H1           -> eyebrow line
//   - H1 and everything up to the first H2                -> hero
//   - Each H2 and the content under it                    -> a section band
//   - Two or more H3 groups under an H2                   -> a card grid
//   - A list whose items all start with a bold number     -> stat strip
//   - Blockquotes                                         -> testimonial cards
//   - A paragraph made only of images                     -> logo strip
//   - A paragraph made only of links                      -> button row (calendar link = primary)
//   - "## FAQ" / "## ... FAQs" with ### questions         -> FAQ list + FAQPage data
//   - "*[IMAGE TODO: ...]*" lines                         -> visible placeholder note
// Articles (blog posts, case studies) keep a reading column instead of bands.

import { visit } from 'unist-util-visit';
import { toString } from 'hast-util-to-string';
import { h } from 'hastscript';
import { CALENDAR_URL, CTA_LABEL } from '../config/site.ts';
import { laneFor, isPost, CTA_LINES } from './lanes.mjs';
import fs from 'node:fs';
import path from 'node:path';

let POSTS = {};
try { POSTS = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'src/data/posts.json'), 'utf8')); } catch { POSTS = {}; }
const fmtDate = (s) => new Date(s + 'T12:00:00Z').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });

const isEl = (n, tag) => n && n.type === 'element' && (!tag || n.tagName === tag);
const isWs = (n) => n.type === 'text' && !n.value.trim();
const cls = (n, ...c) => {
  n.properties = n.properties || {};
  const cur = n.properties.className || [];
  n.properties.className = [...(Array.isArray(cur) ? cur : [cur]), ...c];
  return n;
};
const slugify = (s) =>
  s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);

const isCalendar = (href) => href === CALENDAR_URL;

function linksOnly(p) {
  if (!isEl(p, 'p')) return false;
  const kids = p.children.filter((k) => !(k.type === 'text' && /^[\s·|•]*$/.test(k.value)));
  return kids.length > 0 && kids.every((k) => isEl(k, 'a'));
}
function imagesOnly(p) {
  if (!isEl(p, 'p')) return false;
  const kids = p.children.filter((k) => !isWs(k));
  return kids.length >= 2 && kids.every((k) => isEl(k, 'img'));
}
function heroImage(p) {
  if (!isEl(p, 'p')) return false;
  const kids = p.children.filter((k) => !isWs(k));
  return kids.length === 1 && isEl(kids[0], 'img');
}

function ctaButton(label, href = CALENDAR_URL, variant = 'primary') {
  const props = { href, className: ['btn', `btn-${variant}`] };
  if (/^https?:/.test(href)) props.rel = 'noopener';
  return h('a', props, label);
}

function ctaBlock(line, label = CTA_LABEL, extraClass = '') {
  return h('div', { className: ['cta-inline', extraClass].filter(Boolean) }, [
    line ? h('p', { className: ['cta-line'] }, line) : null,
    h('p', { className: ['cta-actions'] }, [ctaButton(label)]),
  ].filter(Boolean));
}

function buttonRow(p) {
  const links = p.children.filter((k) => isEl(k, 'a'));
  const row = h('p', { className: ['cta-actions'] }, []);
  links.forEach((a, i) => {
    const href = a.properties.href;
    const variant = isCalendar(href) || (i === 0 && links.length > 1 && !links.some((l) => isCalendar(l.properties.href)))
      ? 'primary'
      : isCalendar(href) ? 'primary' : 'secondary';
    cls(a, 'btn', `btn-${variant}`);
    if (/^https?:/.test(href)) a.properties.rel = 'noopener';
    row.children.push(a);
  });
  return row;
}

// Group H3 + following siblings into cards.
function cardify(nodes) {
  const out = [];
  let cards = null;
  let card = null;
  for (const n of nodes) {
    if (isEl(n, 'h3')) {
      if (!cards) {
        cards = h('div', { className: ['cards'] }, []);
        out.push(cards);
      }
      card = h('div', { className: ['card'] }, [n]);
      cards.children.push(card);
    } else if (card && !isWs(n)) {
      card.children.push(n);
    } else if (!isWs(n)) {
      out.push(n);
    }
  }
  return out;
}

function isStatList(n) {
  if (!isEl(n, 'ul')) return false;
  const lis = n.children.filter((k) => isEl(k, 'li'));
  if (lis.length < 2 || lis.length > 6) return false;
  return lis.every((li) => {
    const first = li.children.find((k) => !isWs(k));
    const strong = isEl(first, 'strong') ? first : isEl(first, 'p') ? first.children.find((k) => !isWs(k)) : null;
    return isEl(strong, 'strong') && /\d/.test(toString(strong)) && toString(li).length < 140;
  });
}

function statStrip(ul) {
  const items = ul.children.filter((k) => isEl(k, 'li')).map((li) => {
    const flat = li.children.length === 1 && isEl(li.children[0], 'p') ? li.children[0].children : li.children;
    const strong = flat.find((k) => isEl(k, 'strong'));
    const rest = flat.filter((k) => k !== strong);
    return h('div', { className: ['stat'] }, [
      h('span', { className: ['stat-num'] }, toString(strong)),
      h('span', { className: ['stat-label'] }, rest.map((r) => (r.type === 'text' ? { ...r, value: r.value.replace(/^\s*[·:–-]?\s*/, '') } : r))),
    ]);
  });
  return h('div', { className: ['stats'] }, items);
}

function groupQuotes(nodes) {
  const out = [];
  for (const n of nodes) {
    const prev = out[out.length - 1];
    if (isEl(n, 'blockquote')) {
      if (prev && isEl(prev, 'div') && (prev.properties.className || []).includes('quotes')) prev.children.push(n);
      else out.push(h('div', { className: ['quotes'] }, [n]));
    } else out.push(n);
  }
  return out;
}

function decorate(nodes) {
  return groupQuotes(nodes.filter((n) => !isWs(n))).map((n) => {
    if (isEl(n, 'p') && imagesOnly(n)) return h('div', { className: ['logos'] }, n.children.filter((k) => isEl(k, 'img')));
    if (isEl(n, 'p') && linksOnly(n) && n.children.some((k) => isEl(k, 'a') && (isCalendar(k.properties.href) || /\/$/.test(k.properties.href || '')))) {
      const links = n.children.filter((k) => isEl(k, 'a'));
      // A lone internal link stays a link; button rows need a calendar link or 2+ links.
      if (links.length === 1 && !isCalendar(links[0].properties.href)) return n;
      return buttonRow(n);
    }
    if (isEl(n, 'p') && /^\s*\[IMAGE TODO/.test(toString(n))) return cls(n, 'image-todo');
    if (isEl(n, 'ul') && isStatList(n)) return statStrip(n);
    if (isEl(n, 'blockquote')) return cls(n, 'quote');
    if (isEl(n, 'table')) return h('div', { className: ['table-wrap'] }, [n]);
    return n;
  });
}

const FAQ_RE = /^(faq|faqs|.*\bfaqs?\b.*|questions we hear most|frequently asked questions|questions)$/i;

export default function rehypeTerrayn() {
  return (tree, file) => {
    const fm = (file.data.astro && file.data.astro.frontmatter) || {};
    const slug = fm.slug || '/';
    const schema = fm.schema || 'WebPage';
    const lane = laneFor(slug, schema);
    const article = schema === 'Article';
    const post = isPost(slug, schema);

    // TODO markers get a visible highlight so reviewers can find them.
    visit(tree, 'text', (node, index, parent) => {
      if (!parent || !/\[TODO[^\]]*\]/.test(node.value) || parent.tagName === 'mark') return;
      const parts = node.value.split(/(\[TODO[^\]]*\])/);
      const repl = parts.filter(Boolean).map((t) =>
        /^\[TODO/.test(t) ? h('mark', { className: ['todo'] }, t) : { type: 'text', value: t });
      parent.children.splice(index, 1, ...repl);
      return index + repl.length;
    });

    // Heading ids for anchors / table of contents.
    const toc = [];
    visit(tree, 'element', (n) => {
      if (['h2', 'h3'].includes(n.tagName)) {
        const id = slugify(toString(n));
        n.properties.id = n.properties.id || id;
        if (n.tagName === 'h2') toc.push({ id: n.properties.id, text: toString(n) });
      }
    });

    // External links: rel=noopener (content brief §7.4).
    visit(tree, 'element', (n) => {
      if (n.tagName === 'a' && /^https?:/.test(n.properties.href || '') && !/^https:\/\/www\.terrayn\.com/.test(n.properties.href)) {
        n.properties.rel = 'noopener';
      }
      if (n.tagName === 'img') {
        n.properties.loading = n.properties.loading || 'lazy';
        n.properties.decoding = 'async';
      }
    });

    const kids = tree.children.filter((n) => !isWs(n));
    let i = 0;
    let eyebrow = null;
    if (isEl(kids[0], 'p') && isEl(kids[1], 'h1') && toString(kids[0]).length < 110 && !kids[0].children.some((k) => isEl(k, 'a') || isEl(k, 'img'))) {
      eyebrow = cls(kids[0], 'eyebrow');
      i = 1;
    }
    const h1 = kids.findIndex((n) => isEl(n, 'h1'));
    const firstH2 = kids.findIndex((n) => isEl(n, 'h2'));
    const heroEnd = firstH2 === -1 ? kids.length : firstH2;
    let heroNodes = h1 === -1 ? [] : kids.slice(h1, heroEnd);
    let introNodes = [];
    if (article && heroNodes.length > 1) {
      // Articles: the hero holds the H1, one short dek and any button row; the rest of
      // the intro moves into the reading column.
      const keep = [heroNodes[0]];
      let i2 = 1;
      if (isEl(heroNodes[i2], 'p') && !linksOnly(heroNodes[i2]) && toString(heroNodes[i2]).length <= 260 && !heroNodes[i2].children.some((k) => isEl(k, 'img'))) keep.push(heroNodes[i2++]);
      if (isEl(heroNodes[i2], 'p') && linksOnly(heroNodes[i2])) keep.push(heroNodes[i2++]);
      introNodes = heroNodes.slice(i2);
      heroNodes = keep;
    }
    const pre = kids.slice(i, h1 === -1 ? 0 : h1).filter((n) => n !== eyebrow);
    const rest = kids.slice(heroEnd);

    // Split remaining content into H2 sections.
    const sections = [];
    for (const n of rest) {
      if (isEl(n, 'h2')) sections.push({ h2: n, body: [] });
      else if (sections.length) sections[sections.length - 1].body.push(n);
    }

    // FAQ extraction (FAQPage JSON-LD must equal the visible text, content brief §3.6).
    const faqs = [];
    for (const s of sections) {
      if (!FAQ_RE.test(toString(s.h2).trim())) continue;
      s.faq = true;
      let cur = null;
      for (const n of s.body) {
        if (isEl(n, 'h3')) {
          cur = { q: toString(n).trim(), a: [] };
          faqs.push(cur);
        } else if (cur && !isWs(n)) {
          cur.a.push(toString(n).trim());
        }
      }
    }
    fm.faqs = faqs.filter((f) => f.a.length).map((f) => ({ q: f.q, a: f.a.join('\n\n') }));
    fm.toc = toc;
    fm.h1Count = kids.filter((n) => isEl(n, 'h1')).length;
    fm.lane = lane;
    fm.endsWithCta = false;

    const hasCalendar = (nodes) => {
      let found = false;
      nodes.forEach((n) => visit(n, 'element', (e) => { if (e.tagName === 'a' && isCalendar(e.properties.href)) found = true; }));
      return found;
    };

    // ---------- hero ----------
    let heroImg = null;
    heroNodes = heroNodes.filter((n) => {
      if (!heroImg && heroImage(n) && !article) { heroImg = n.children.find((k) => isEl(k, 'img')); return false; }
      return true;
    });
    if (heroImg) { heroImg.properties.loading = 'eager'; heroImg.properties.fetchpriority = 'high'; }
    heroNodes = decorate(heroNodes);
    if (!hasCalendar(heroNodes) && !post) {
      heroNodes.push(ctaBlock(CTA_LINES.hero[lane], slug.startsWith('/lsa-ads/') ? 'Book an LSA Review' : CTA_LABEL, 'cta-hero'));
    }
    // Post meta (date line) and featured image, from frontmatter or src/data/posts.json.
    if (post) {
      const m = POSTS[slug] || {};
      const pub = fm.published ? new Date(fm.published).toISOString().slice(0, 10) : m.published;
      const upd = fm.updated ? new Date(fm.updated).toISOString().slice(0, 10) : m.updated;
      const line = 'By Terrayn' + (upd && upd !== pub ? ` · Updated ${fmtDate(upd)}` : pub ? ` · ${fmtDate(pub)}` : '');
      heroNodes.push(h('p', { className: ['post-meta'] }, [
        line.split(' · ')[0],
        ...(upd || pub ? [' · ', h('time', { datetime: upd || pub }, line.split(' · ')[1])] : []),
      ]));
      const img = fm.hero_image || m.image;
      if (img) heroNodes.push(h('figure', { className: ['post-hero-img'] }, [h('img', { src: img, alt: fm.hero_alt || m.alt || '', width: m.w, height: m.h, loading: 'eager', fetchpriority: 'high', decoding: 'async' })]));
    }
    const heroText = h('div', { className: ['hero-text'] }, [eyebrow, ...heroNodes].filter(Boolean));
    const hero = h('header', { className: ['hero', heroImg ? 'hero-split' : '', article ? 'hero-article' : ''].filter(Boolean) }, [
      h('div', { className: ['container', 'hero-grid'] }, [heroText, heroImg ? h('figure', { className: ['hero-figure'] }, [heroImg]) : null].filter(Boolean)),
    ]);

    // ---------- body ----------
    const out = [...pre];
    if (article) {
      // Reading column. Insert the blog-inline CTA after the first H2 section (content brief §2.5).
      const col = h('div', { className: ['prose'] }, []);
      if (introNodes.length) col.children.push(h('div', { className: ['prose-intro'] }, decorate(introNodes)));
      sections.forEach((s, idx) => {
        const body = decorate(s.body);
        const block = h('section', { className: ['prose-section', s.faq ? 'faq' : ''].filter(Boolean), 'aria-labelledby': s.h2.properties.id }, [s.h2, ...(s.faq ? cardify(body) : body)]);
        col.children.push(block);
        if (idx === 0 && sections.length > 1 && !hasCalendar(s.body)) {
          col.children.push(ctaBlock(post ? CTA_LINES.blogInline[lane] : CTA_LINES.mid[lane], slug === '/lsa-ads/' ? 'Book an LSA Review' : CTA_LABEL, 'cta-mid'));
        }
      });
      if (post && toc.length >= 4) {
        col.children.unshift(h('details', { className: ['toc'] }, [
          h('summary', 'On this page'),
          h('ol', toc.map((t) => h('li', [h('a', { href: '#' + t.id }, t.text)]))),
        ]));
      }
      out.push(h('div', { className: ['container', 'article-body'] }, [col]));
    } else {
      sections.forEach((s, idx) => {
        let body = decorate(s.body);
        const h3s = body.filter((n) => isEl(n, 'h3')).length;
        const longText = body.some((n) => isEl(n, 'p') && toString(n).length > 600);
        if ((h3s >= 2 && !longText) || s.faq) body = cardify(body);
        const isLast = idx === sections.length - 1;
        const endsWithCta = isLast && !s.faq && hasCalendar(s.body.slice(-2));
        if (endsWithCta) fm.endsWithCta = true;
        const variant = endsWithCta
          ? ['band', 'end-cta', 'band-end']
          : ['band', idx % 2 === 0 ? 'band-a' : 'band-b', s.faq ? 'faq' : '', h3s >= 2 ? 'has-cards' : ''].filter(Boolean);
        out.push(h('section', { className: variant, 'aria-labelledby': s.h2.properties.id }, [
          h('div', { className: ['container'] }, [s.h2, ...body]),
        ]));
      });
    }

    tree.children = [hero, ...out];
  };
}
