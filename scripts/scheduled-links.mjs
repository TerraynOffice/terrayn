#!/usr/bin/env node
// Runs after astro build. A link to a post that is scheduled but not live yet (see isScheduled in
// src/lib/lanes.mjs) is turned into plain text, so no page links to a URL that does not exist yet.
// Done on the built HTML rather than in the Markdown pipeline so cached renders can't keep a stale state.
import fs from 'node:fs';
import path from 'node:path';
import { isScheduled } from '../src/lib/lanes.mjs';

const DIST = path.resolve('dist');
const walk = (d, out = []) => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const f = path.join(d, e.name);
    if (e.isDirectory()) walk(f, out); else if (f.endsWith('.html')) out.push(f);
  }
  return out;
};
let changed = 0;
for (const f of walk(DIST)) {
  const s = fs.readFileSync(f, 'utf8');
  const t = s.replace(/<a\b[^>]*\bhref="(\/[a-z0-9-]+\/)"[^>]*>([\s\S]*?)<\/a>/g, (m, href, inner) => {
    if (!isScheduled(href) || fs.existsSync(path.join(DIST, href, 'index.html'))) return m;
    changed++;
    return inner;
  });
  if (t !== s) fs.writeFileSync(f, t);
}
console.log(`scheduled-links: ${changed} links to scheduled posts shown as plain text`);
