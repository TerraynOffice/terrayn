// Records width/height for every image in public/ so pages can set intrinsic sizes (no layout shift).
// Runs before astro build; output is read by src/lib/rehype-terrayn.mjs.
import { readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
import sharp from 'sharp';

const root = 'public';
const out = {};
const walk = (d) => readdirSync(d).forEach((f) => {
  const p = join(d, f);
  if (statSync(p).isDirectory()) return walk(p);
  if (/\.(png|jpe?g|webp|gif|avif|svg)$/i.test(extname(p))) out['/' + relative(root, p).split('\\').join('/')] = p;
});
walk(root);
const dims = {};
for (const [url, p] of Object.entries(out)) {
  try {
    const m = await sharp(p).metadata();
    if (m.width && m.height) dims[url] = [m.width, m.height];
  } catch { /* unreadable file: skip */ }
}
writeFileSync('src/data/img-dims.json', JSON.stringify(dims));
console.log(`img-dims: ${Object.keys(dims).length} images`);
