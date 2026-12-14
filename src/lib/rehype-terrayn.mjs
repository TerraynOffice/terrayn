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
import { icon, iconFor } from './icons.mjs';
import fs from 'node:fs';
import path from 'node:path';

let POSTS = {};
try { POSTS = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'src/data/posts.json'), 'utf8')); } catch { POSTS = {}; }
// Intrinsic image sizes from scripts/img-dims.mjs, so images reserve space before they load.
let DIMS = {};
try { DIMS = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'src/data/img-dims.json'), 'utf8')); } catch { DIMS = {}; }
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

const isCalendar = (href) => href === CALENDAR_URL || href === '#pick-a-time';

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

function ctaBlock(line, label = CTA_LABEL, extraClass = '', href = CALENDAR_URL) {
  return h('div', { className: ['cta-inline', extraClass].filter(Boolean) }, [
    line ? h('p', { className: ['cta-line'] }, line) : null,
    h('p', { className: ['cta-actions'] }, [ctaButton(label, href)]),
  ].filter(Boolean));
}

function buttonRow(p) {
  const links = p.children.filter((k) => isEl(k, 'a'));
  const row = h('p', { className: ['cta-actions'] }, []);
  links.forEach((a, i) => {
    const href = a.properties.href;
    const variant = isCalendar(href) || (/^mailto:/.test(href || '') && links.length === 1) || (i === 0 && links.length > 1 && !links.some((l) => isCalendar(l.properties.href)))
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
    if (isEl(n, 'p') && linksOnly(n) && n.children.some((k) => isEl(k, 'a') && (isCalendar(k.properties.href) || (/^mailto:/.test(k.properties.href || '') && !toString(k).includes('@')) || /\/$/.test(k.properties.href || '')))) {
      const links = n.children.filter((k) => isEl(k, 'a'));
      // A lone internal link stays a link; button rows need a calendar link or 2+ links.
      if (links.length === 1 && !isCalendar(links[0].properties.href) && !(/^mailto:/.test(links[0].properties.href || '') && !toString(links[0]).includes('@'))) return n;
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

    if (post) {
      // Heading levels never skip (an h4 straight under an h2 becomes an h3). Text is unchanged.
      const stack = [];
      visit(tree, 'element', (n) => {
        const m = /^h([1-6])$/.exec(n.tagName);
        if (!m) return;
        const orig = +m[1];
        while (stack.length && stack[stack.length - 1][0] >= orig) stack.pop();
        const lv = stack.length ? Math.min(orig, stack[stack.length - 1][1] + 1) : orig;
        n.tagName = 'h' + lv;
        stack.push([orig, lv]);
      });
      // Runs of "✅ item ✅ item" in one paragraph become a check list (same words, one item per line).
      visit(tree, 'element', (n, idx, parent) => {
        if (!parent || n.tagName !== 'p' || (toString(n).match(/✅/g) || []).length < 2) return;
        const items = [];
        let cur = null;
        for (const k of n.children) {
          if (k.type === 'text' && k.value.includes('✅')) {
            const parts = k.value.split('✅');
            parts.forEach((t, j) => {
              if (j > 0) { cur = h('li', []); items.push(cur); }
              const v = j > 0 ? t.replace(/^\s+/, '') : t;
              if (v && cur) cur.children.push({ type: 'text', value: v });
              else if (v.trim() && !cur) { cur = h('li', []); items.push(cur); cur.children.push({ type: 'text', value: v }); }
            });
          } else if (k.type === 'element' && k.tagName === 'br') { /* line break between items */ }
          else if (cur) cur.children.push(k);
          else { cur = h('li', []); items.push(cur); cur.children.push(k); }
        }
        items.forEach((li) => { const t = li.children[li.children.length - 1]; if (t && t.type === 'text') t.value = t.value.replace(/\s+$/, ''); });
        parent.children[idx] = h('ul', { className: ['checks'] }, items);
      });
      // A lone "or" left between two banner CTAs reads as a stray word; keep it as a divider.
      visit(tree, 'element', (n) => {
        if (n.tagName === 'p' && toString(n).trim().toLowerCase() === 'or') cls(n, 'or-divider');
      });
    }

    // External links: rel=noopener (content brief §7.4).
    visit(tree, 'element', (n) => {
      if (n.tagName === 'a' && /^https?:/.test(n.properties.href || '') && !/^https:\/\/www\.terrayn\.com/.test(n.properties.href)) {
        n.properties.rel = 'noopener';
      }
      if (n.tagName === 'img') {
        n.properties.loading = n.properties.loading || 'lazy';
        n.properties.decoding = 'async';
        const d = DIMS[decodeURI(n.properties.src || '')];
        if (d && !n.properties.width) { n.properties.width = d[0]; n.properties.height = d[1]; }
      }
    });

    const kids = tree.children.filter((n) => !isWs(n));
    let i = 0;
    let eyebrow = null;
    if (isEl(kids[0], 'p') && isEl(kids[1], 'h1') && toString(kids[0]).length < 110 && !kids[0].children.some((k) => isEl(k, 'a') || isEl(k, 'img'))) {
      eyebrow = cls(kids[0], 'eyebrow');
      i = 1;
    }
    if (!eyebrow && post) eyebrow = h('p', { className: ['eyebrow'] }, lane === 'cannabis' ? 'Cannabis Marketing' : 'Local Growth');
    const h1 = kids.findIndex((n) => isEl(n, 'h1'));
    if (h1 !== -1) fm.h1 = toString(kids[h1]).trim();
    fm.words = toString(tree).split(/\s+/).filter(Boolean).length;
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

    // Hero cards: a first section that is only a list of "**Title:** text" items moves into
    // the hero's right column as icon cards (live service-page hero).
    let heroCards = null;
    if (!article && sections.length) {
      const b = sections[0].body.filter((n) => !isWs(n));
      if (b.length === 1 && isEl(b[0], 'ul') && !isStatList(b[0])) {
        const lis = b[0].children.filter((k) => isEl(k, 'li'));
        const ok = lis.length >= 2 && lis.length <= 6 && lis.every((li) => { const f = (isEl(li.children[0], 'p') ? li.children[0].children : li.children).find((k) => !isWs(k)); return isEl(f, 'strong'); });
        if (ok) {
          heroCards = h('div', { className: ['hero-cards'] }, lis.map((li) => {
            const flat = isEl(li.children[0], 'p') ? li.children[0].children : li.children;
            const st = flat.find((k) => isEl(k, 'strong'));
            const t = toString(st).replace(/:\s*$/, '');
            const link = st.children.find((k) => isEl(k, 'a'));
            const rest = flat.filter((k) => k !== st).map((r) => (r.type === 'text' ? { ...r, value: r.value.replace(/^\s*[:–-]?\s*/, '') } : r));
            const d = rest.length && rest[0].type === 'text' ? [{ ...rest[0], value: rest[0].value.charAt(0).toUpperCase() + rest[0].value.slice(1) }, ...rest.slice(1)] : rest;
            const parts = [icon(iconFor(t)), h('p', { className: ['hero-card-title'] }, t), h('p', { className: ['hero-card-text'] }, d)];
            return link ? h('a', { className: ['hero-card', 'is-link'], href: link.properties.href }, parts) : h('div', { className: ['hero-card'] }, parts);
          }));
          sections.shift();
        }
      }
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
      // Raw HTML CTA blocks in Markdown (<div class="cta-inline">) count too.
      nodes.forEach((n) => visit(n, 'raw', (r) => { if (new RegExp(`href="(${CALENDAR_URL}|#pick-a-time)"`).test(r.value)) found = true; }));
      return found;
    };

    // ---------- hero ----------
    let heroImg = null;
    heroNodes = heroNodes.filter((n) => {
      if (!heroImg && heroImage(n) && !article) { heroImg = n.children.find((k) => isEl(k, 'img')); return false; }
      return true;
    });
    // Raw <div class="hero-aside"> in the hero becomes the right column (Dutchie partner page).
    let heroAside = null;
    // Raw <div class="logo-marquee"> in the hero renders as a strip right under the hero.
    let marquee = null;
    heroNodes = heroNodes.filter((n) => {
      if (!marquee && ((isEl(n, 'div') && (n.properties.className || []).includes('logo-marquee')) || (n.type === 'raw' && /class="logo-marquee/.test(n.value)))) { marquee = n; return false; }
      return true;
    });
    heroNodes = heroNodes.filter((n) => {
      if (!heroAside && ((isEl(n, 'div') && (n.properties.className || []).includes('hero-aside')) || (n.type === 'raw' && /class="hero-aside/.test(n.value)))) { heroAside = n; return false; }
      return true;
    });
    if (heroImg) { heroImg.properties.loading = 'eager'; heroImg.properties.fetchpriority = 'high'; }
    heroNodes = decorate(heroNodes);
    // Page-specific hero buttons that replace the calendar CTA (Kevin, Dec 2 2026).
    const HERO_OVERRIDE = {
      '/careers/': { label: 'Interested in Joining the Team', href: 'mailto:kevin.haller@terrayn.com?subject=' + encodeURIComponent('Interested in Joining the Team') },
    };
    if (HERO_OVERRIDE[slug] && !post) {
      heroNodes.push(ctaBlock(null, HERO_OVERRIDE[slug].label, 'cta-hero', HERO_OVERRIDE[slug].href));
    } else if (!hasCalendar(heroNodes) && !post) {
      heroNodes.push(ctaBlock(CTA_LINES.hero[lane], slug.startsWith('/lsa-ads/') ? 'Book an LSA Review' : CTA_LABEL, 'cta-hero'));
    }
    // Post meta (date line) and featured image, from frontmatter or src/data/posts.json.
    let postFigure = null;
    if (post) {
      const m = POSTS[slug] || {};
      const pub = fm.published ? new Date(fm.published).toISOString().slice(0, 10) : m.published;
      const upd = fm.updated ? new Date(fm.updated).toISOString().slice(0, 10) : m.updated;
      const line = 'By ' + (m.author || 'Terrayn') + (upd && upd !== pub ? ` · Updated ${fmtDate(upd)}` : pub ? ` · ${fmtDate(pub)}` : '');
      const mins = Math.max(1, Math.round(fm.words / 230));
      heroNodes.push(h('p', { className: ['post-meta'] }, [
        h('span', line.split(' · ')[0]),
        ...(upd || pub ? [h('time', { datetime: upd || pub }, line.split(' · ')[1])] : []),
        h('span', `${mins} min read`),
      ]));
      heroNodes.unshift(h('nav', { className: ['crumbs'], ariaLabel: 'Breadcrumb' }, [
        h('ol', [
          h('li', [h('a', { href: '/' }, 'Home')]),
          h('li', [h('a', { href: '/blog/' }, 'Blog')]),
          h('li', { ariaCurrent: 'page' }, fm.h1 || ''),
        ]),
      ]));
      const img = fm.hero_image || m.image;
      if (img) postFigure = h('figure', { className: ['post-hero-img'] }, [h('img', { src: img, alt: fm.hero_alt || m.alt || '', width: m.w, height: m.h, loading: 'eager', fetchpriority: 'high', decoding: 'async' })]);
    }
    const crumbs = post && isEl(heroNodes[0], 'nav') ? heroNodes.shift() : null;
    const heroText = h('div', { className: ['hero-text'] }, [crumbs, eyebrow, ...heroNodes].filter(Boolean));
    const side = heroAside || postFigure || (heroImg ? h('figure', { className: ['hero-figure'] }, [heroImg]) : heroCards);
    const hero = h('header', { className: ['hero', side ? 'hero-split' : '', article ? 'hero-article' : '', post ? 'hero-post' : ''].filter(Boolean) }, [
      h('div', { className: ['container', 'hero-grid'] }, [heroText, side].filter(Boolean)),
    ]);

    // ---------- body ----------
    const out = [...pre];
    if (article) {
      // Reading column. Insert the blog-inline CTA after the first H2 section (content brief §2.5).
      const col = h('div', { className: ['prose'] }, []);
      if (introNodes.length) col.children.push(h('div', { className: ['prose-intro'] }, decorate(introNodes)));
      sections.forEach((s, idx) => {
        const body = decorate(s.body);
        let faqBody = null;
        if (s.faq && post && /^(faqs?|frequently asked questions)\b|\bfaqs?$/i.test(toString(s.h2).trim())) {
          const items = [];
          let cur = null;
          const lead = [];
          for (const n of body) {
            if (isEl(n, 'h3')) { cur = h('details', { className: ['acc'] }, [h('summary', [toString(n)]), h('div', { className: ['acc-body'] }, [])]); items.push(cur); }
            else if (cur) cur.children[1].children.push(n);
            else lead.push(n);
          }
          if (items[0]) items[0].properties.open = true;
          faqBody = [...lead, ...items];
        }
        const block = h('section', { className: ['prose-section', s.faq ? 'faq' : '', /^keep reading$/i.test(toString(s.h2).trim()) ? 'keep-reading' : ''].filter(Boolean), 'aria-labelledby': s.h2.properties.id }, [s.h2, ...(faqBody || (s.faq ? cardify(body) : body))]);
        col.children.push(block);
        if (idx === 0 && sections.length > 1 && !hasCalendar(s.body)) {
          col.children.push(ctaBlock(post ? CTA_LINES.blogInline[lane] : CTA_LINES.mid[lane], slug === '/lsa-ads/' ? 'Book an LSA Review' : CTA_LABEL, 'cta-mid'));
        }
      });
      const tocNav = toc.length >= 3 ? h('nav', { className: ['toc-side'], ariaLabel: 'On this page' }, [
        h('p', { className: ['toc-title'] }, 'On This Page'),
        h('ol', toc.filter((t) => !/^keep reading$/i.test(t.text)).map((t) => h('li', [h('a', { href: '#' + t.id }, t.text)]))),
      ]) : null;
      out.push(h('div', { className: ['article-wrap'] }, [
        h('div', { className: ['container', 'article-body', tocNav ? 'has-toc' : ''].filter(Boolean) }, [tocNav, col].filter(Boolean)),
      ]));
    } else {
      // Section kinds mirror the live site's page patterns (Dec 2026 design):
      // cream and dark bands, numbered process steps, white result cards, FAQ accordions
      // with a "Pairs well with" card, image/text splits and a light-green closing band.
      const h3sOf = (b) => b.filter((n) => isEl(n, 'h3'));
      let prevTone = 'dark';
      let pairs = null;
      const pairsIdx = sections.findIndex((s) => /^pairs well with/i.test(toString(s.h2).trim()));
      if (pairsIdx > 0 && sections[pairsIdx - 1].faq) { pairs = sections[pairsIdx]; sections.splice(pairsIdx, 1); }
      // Case studies: "The context" followed by "Pairs well with" share one band, text left and the pairs card right.
      let ctxPairs = null;
      if (!pairs && pairsIdx > 0 && /^(the context|how we measured it)$/i.test(toString(sections[pairsIdx - 1].h2).trim())) { ctxPairs = sections[pairsIdx]; sections.splice(pairsIdx, 1); }
      // Two short text-only sections in a row sit side by side (live "The problem / Our approach").
      const textOnly = (s) => !s.faq && s.body.filter((n) => !isWs(n)).every((n) => isEl(n, 'p') && !linksOnly(n) && !heroImage(n) && !imagesOnly(n) || isEl(n, 'blockquote')) && s.body.filter((n) => isEl(n, 'p')).length <= 3 && s.body.some((n) => isEl(n, 'p'));
      for (let k = 0; k < sections.length - 1; k++) {
        const a = sections[k], b = sections[k + 1];
        if (k + 1 === sections.length - 1 && hasCalendar(b.body)) continue;
        const noDuo = (x) => /results?|success stor|^proof$|^the context$|^how we measured it$/i.test(toString(x.h2).trim());
        if (textOnly(a) && textOnly(b) && !a.body.some((n) => isEl(n, 'blockquote')) && b.body.filter((n) => isEl(n, 'blockquote')).length <= 1 && !noDuo(a) && !noDuo(b)) {
          const quotes = b.body.filter((n) => isEl(n, 'blockquote'));
          const colB = b.body.filter((n) => !isEl(n, 'blockquote'));
          sections.splice(k, 2, { h2: a.h2, duo: [a, { h2: b.h2, body: colB }], quotes, body: [] });
        }
      }
      sections.forEach((s, idx) => {
        if (s.duo) {
          const tone = prevTone === 'dark' ? 'cream' : 'dark';
          prevTone = tone;
          const cols = s.duo.map((c) => { c.h2.tagName = 'h2'; return h('div', { className: ['duo-col'] }, [c.h2, ...decorate(c.body)]); });
          const qs = s.quotes.length ? decorate(s.quotes) : [];
          out.push(h('section', { className: ['band', `tone-${tone}`, 'kind-duo'], 'aria-labelledby': s.h2.properties.id }, [
            h('div', { className: ['container'] }, [h('div', { className: ['duo'] }, cols), ...qs]),
          ]));
          return;
        }
        const title = toString(s.h2).trim();
        let body = decorate(s.body);
        const h3s = h3sOf(body);
        const isLast = idx === sections.length - 1;
        const endsWithCta = isLast && !s.faq && (hasCalendar(s.body.slice(-2)) || body.length > 1 && isEl(body[body.length - 1], 'p') && (body[body.length - 1].properties.className || []).includes('cta-actions'));
        if (endsWithCta) {
          fm.endsWithCta = true;
          out.push(h('section', { className: ['band', 'end-cta', 'band-end'], 'aria-labelledby': s.h2.properties.id }, [
            h('div', { className: ['container', 'end-cta-row'] }, [
              h('div', { className: ['end-cta-text'] }, [s.h2, ...body.filter((n) => !(isEl(n, 'p') && (n.properties.className || []).includes('cta-actions')))]),
              ...body.filter((n) => isEl(n, 'p') && (n.properties.className || []).includes('cta-actions')),
            ]),
          ]));
          return;
        }
        const stats = body.filter((n) => isEl(n, 'div') && (n.properties.className || []).includes('stats'));
        const onlyStats = stats.length === 1 && body.length === 1;
        const hasLogos = body.some((n) => isEl(n, 'div') && (n.properties.className || []).includes('logos'));
        const hasQuotes = body.some((n) => isEl(n, 'div') && (n.properties.className || []).includes('quotes'));
        const soloImg = body.find((n) => isEl(n, 'p') && heroImage(n));
        let kind = 'default';
        let tone = null;
        if (onlyStats) { kind = 'statband'; tone = 'cream'; }
        else if (hasLogos) { kind = 'logos'; tone = 'dark'; }
        else if (s.faq) { kind = 'faq'; tone = 'dark'; }
        else if (h3s.length >= 3 && h3s.length <= 6 && h3s.every((x) => /^\d+\.\s/.test(toString(x)))) { kind = 'steps'; tone = 'dark'; }
        else if (h3s.length === 3 && h3s.some((x) => /^what (it is|you get)$/i.test(toString(x).trim()))) { kind = 'triad'; tone = 'cream'; }
        else if (/^proof$/i.test(title)) { kind = 'results'; }
        else if (soloImg && !h3s.length) { kind = 'split'; }
        else if (/results?|success stor|^proof$/i.test(title)) { kind = 'results'; }
        else if (hasQuotes) { kind = 'quotes'; tone = 'cream'; }
        if (ctxPairs && /^(the context|how we measured it)$/i.test(title)) kind = 'context';
        if (!tone) tone = prevTone === 'dark' ? 'cream' : 'dark';
        prevTone = tone;

        let inner;
        if (kind === 'steps') {
          const steps = [];
          let cur = null;
          for (const n of body) {
            if (isEl(n, 'h3')) {
              const m = toString(n).match(/^(\d+)\.\s*(.*)$/);
              n.children = [{ type: 'text', value: m[2] }];
              cur = h('li', { className: ['step'] }, [h('span', { className: ['step-num'] }, m[1]), n]);
              steps.push(cur);
            } else if (cur) cur.children.push(n);
          }
          const lead = body.slice(0, Math.max(0, body.findIndex((k) => isEl(k, 'h3') || (isEl(k, 'li') && (k.properties.className || []).includes('step')))));
          inner = [s.h2, ...lead.filter((n) => !isEl(n, 'h3')), h('ol', { className: ['steps'] }, steps)];
        } else if (kind === 'triad') {
          inner = [s.h2, ...cardify(body)];
          inner.forEach((n) => { if (isEl(n, 'div') && (n.properties.className || []).includes('cards')) cls(n, 'triad'); });
        } else if (kind === 'results') {
          // An image in a results section becomes the photo panel behind the big number.
          let photo = null, pastH3 = false;
          body = body.filter((n) => {
            if (isEl(n, 'h3')) pastH3 = true;
            if (photo || pastH3) return true;
            const im = isEl(n, 'p') && n.children.filter((c) => !isWs(c)).length === 1 && isEl(n.children.find((c) => !isWs(c)), 'img') ? n.children.find((c) => !isWs(c))
              : isEl(n, 'div') && (n.properties.className || []).includes('logos') && n.children.filter((c) => isEl(c, 'img')).length === 1 ? n.children.find((c) => isEl(c, 'img')) : null;
            if (im) { photo = im; return false; }
            return true;
          });
          // A closing "See All Case Studies" line sits under the cards as a button, not inside the last card.
          let allLink = null;
          const lastN = body.filter((n) => !isWs(n)).slice(-1)[0];
          if (lastN && isEl(lastN, 'p') && lastN.children.filter((c) => !isWs(c)).length === 1 && isEl(lastN.children.find((c) => !isWs(c)), 'a') && /^\/case-studies\/$/.test(lastN.children.find((c) => !isWs(c)).properties.href || '')) {
            body = body.filter((n) => n !== lastN);
            const a = lastN.children.find((c) => !isWs(c));
            allLink = h('p', { className: ['cta-actions', 'results-all'] }, [h('a', { href: a.properties.href, className: ['btn', 'btn-secondary'] }, toString(a))]);
          }
          const groups = h3s.length ? cardify(body) : [h('div', { className: ['cards'] }, [h('div', { className: ['card'] }, body)])];
          inner = [s.h2];
          for (const g of groups) {
            if (!(isEl(g, 'div') && (g.properties.className || []).includes('cards'))) { inner.push(g); continue; }
            for (const card of g.children) {
              const hd = card.children.find((k) => isEl(k, 'h3'));
              // A card's own image (hub cards) becomes its photo panel.
              const imgP = card.children.find((k) => isEl(k, 'p') && k.children.filter((c) => !isWs(c)).length === 1 && isEl(k.children.find((c) => !isWs(c)), 'img'));
              const cardPhoto = imgP ? imgP.children.find((c) => !isWs(c)) : photo;
              if (imgP) card.children = card.children.filter((k) => k !== imgP);
              // A paragraph that is only a bold stat ("**+148%**") is the card's big number.
              const statP = card.children.find((k) => isEl(k, 'p') && k.children.filter((c) => !isWs(c)).length === 1 && isEl(k.children.find((c) => !isWs(c)), 'strong') && /^[$+\d]/.test(toString(k).trim()) && toString(k).trim().length <= 14);
              const rest = card.children.filter((k) => k !== hd && k !== statP);
              // Link-only lines in a result card read as an arrow link, not a button.
              rest.forEach((k) => { if (isEl(k, 'p') && k.children.filter((c) => !isWs(c)).length === 1 && isEl(k.children.find((c) => !isWs(c)), 'a')) { const a = k.children.find((c) => !isWs(c)); a.properties.className = []; k.properties.className = ['card-link']; } });
              const statsIn = rest.find((k) => isEl(k, 'div') && (k.properties.className || []).includes('stats'));
              const txt = rest.map((k) => toString(k)).join(' ');
              const big = statP ? toString(statP).trim() : (hd && /^[$+\d]/.test(toString(hd).trim()) && toString(hd).trim().length <= 12) ? toString(hd).trim() : (hd && /^[$+\d]/.test(toString(hd).trim())) ? (toString(hd).match(/\$[\d,.]+\s?[MK]?\+?|\+?[\d.]+%|[\d.]+X\+?|\d+\s?→\s?\d+/) || [null])[0] : (txt.match(/\$[\d,.]+\s?[MK]?\+?|\+?[\d.]+%|[\d.]+X\+?|\d+\s?→\s?\d+/) || [null])[0];
              const eyebrowTxt = hd && toString(hd).includes(' · ') ? toString(hd).trim().toUpperCase() : title.toUpperCase() + (hd && !/^[$+\d]/.test(toString(hd).trim()) ? ' · ' + toString(hd).trim() : '');
              inner.push(h('div', { className: ['result-card'] }, [
                big && !statsIn ? h('div', { className: ['result-big', cardPhoto ? 'has-photo' : ''].filter(Boolean) }, [cardPhoto, h('span', { className: ['result-num'] }, big)].filter(Boolean)) : null,
                h('div', { className: ['result-text'] }, [h('p', { className: ['result-eyebrow'] }, eyebrowTxt), ...rest]),
              ].filter(Boolean)));
            }
          }
          if (allLink) inner.push(allLink);
          s.h2.properties.className = ['sr-only'];
        } else if (kind === 'context') {
          const pb = decorate(ctxPairs.body);
          pb.forEach((n) => { if (isEl(n, 'ul')) cls(n, 'dots'); });
          const aside = h('aside', { className: ['pairs-card'] }, [
            h('p', { className: ['pairs-eyebrow'] }, 'Pairs well with'),
            h('p', { className: ['pairs-title'] }, 'Most partners also run:'),
            ...pb,
          ]);
          body.forEach((n, i) => { if (i === body.length - 1 && isEl(n, 'p') && /^Source:/.test(toString(n))) cls(n, 'cs-source'); });
          inner = [h('div', { className: ['faq-grid'] }, [h('div', { className: ['faq-main'] }, [s.h2, ...body]), aside])];
          ctxPairs = null;
        } else if (kind === 'faq') {
          const items = [];
          let cur = null;
          for (const n of body) {
            if (isEl(n, 'h3')) { cur = h('details', { className: ['acc'] }, [h('summary', [toString(n)]), h('div', { className: ['acc-body'] }, [])]); items.push(cur); }
            else if (cur) cur.children[1].children.push(n);
          }
          if (items[0]) items[0].properties.open = true;
          const lead = body.filter((n) => body.indexOf(n) < body.findIndex((k) => isEl(k, 'h3')));
          const main = h('div', { className: ['faq-main'] }, [s.h2, ...lead, ...items]);
          let aside = null;
          if (pairs) {
            const pb = decorate(pairs.body);
            pb.forEach((n) => { if (isEl(n, 'ul')) cls(n, 'dots'); });
            aside = h('aside', { className: ['pairs-card'] }, [
              h('p', { className: ['pairs-eyebrow'] }, 'Pairs well with'),
              h('p', { className: ['pairs-title'] }, 'Most partners also run:'),
              ...pb,
              h('p', { className: ['cta-actions'] }, [ctaButton(CTA_LABEL)]),
            ]);
            pairs = null;
          }
          inner = [h('div', { className: aside ? ['faq-grid'] : ['faq-grid', 'faq-solo'] }, [main, aside].filter(Boolean))];
        } else if (kind === 'split') {
          const img = soloImg.children.find((k) => isEl(k, 'img'));
          const text = body.filter((n) => n !== soloImg);
          inner = [h('div', { className: ['split'] }, [h('figure', { className: ['split-figure'] }, [img]), h('div', { className: ['split-text'] }, [s.h2, ...text])])];
        } else if (kind === 'statband') {
          s.h2.properties.className = ['sr-only'];
          inner = [s.h2, ...body];
        } else {
          if ((h3s.length >= 2 && !body.some((n) => isEl(n, 'p') && toString(n).length > 600)) || s.faq) body = cardify(body);
          inner = [s.h2, ...body];
        }
        // Icons on card titles (live site style).
        inner.forEach((n) => visit(n, 'element', (e) => {
          if (e.tagName === 'div' && (e.properties.className || []).includes('card') && !(e.properties.className || []).includes('no-ico')) {
            const hd = e.children.find((k) => isEl(k, 'h3'));
            // Paragraphs that are only a link become the card's bold arrow CTA.
            e.children.forEach((k) => { if (isEl(k, 'p') && k.children.filter((c) => !isWs(c)).length === 1 && isEl(k.children.find((c) => !isWs(c)), 'a')) cls(k, 'card-link'); });
            // A single image right under the card title is the partner logo; it replaces the icon.
            const logo = e.children.find((k) => (isEl(k, 'div') && (k.properties.className || []).includes('logos') && k.children.filter((c) => isEl(c, 'img')).length === 1) || (isEl(k, 'p') && k.children.filter((c) => !isWs(c)).length === 1 && isEl(k.children.find((c) => !isWs(c)), 'img')));
            if (logo) {
              e.children = e.children.filter((k) => k !== logo);
              e.children.unshift(h('div', { className: ['card-logo'] }, logo.children.filter((c) => isEl(c, 'img'))));
            } else if (hd && kind !== 'triad') e.children.unshift(icon(iconFor(toString(hd))));
          }
        }));
        out.push(h('section', { className: ['band', `tone-${tone}`, `kind-${kind}`], 'aria-labelledby': s.h2.properties.id }, [
          h('div', { className: ['container'] }, inner),
        ]));
      });
    }

    tree.children = [hero, ...(marquee ? [h('section', { className: ['logo-strip'], ariaLabel: 'Clients' }, [marquee])] : []), ...out];
  };
}
