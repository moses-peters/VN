import * as esbuild from 'esbuild';
import { writeFileSync } from 'fs';
const r = await esbuild.build({ entryPoints: ['/home/claude/vndemo/src/lib/catalog.ts'], bundle: true, format: 'esm', write: false, platform: 'node' });
writeFileSync('/home/claude/tools/catalog.mjs', r.outputFiles[0].text);
const c = await import('/home/claude/tools/catalog.mjs');
const out = { PRODUCTS: c.PRODUCTS, LINES: c.LINES, FAMILIES: c.FAMILIES, COLLECTIONS: c.COLLECTIONS, SITE_IMAGES: c.SITE_IMAGES, LINE_IMAGES: c.LINE_IMAGES, LINE_COPY: c.LINE_COPY, TONES: c.TONES, TONE_SWATCH: c.TONE_SWATCH, CARE: c.CARE, BUDGETS: c.BUDGETS,
  tones: Object.fromEntries(c.PRODUCTS.map(p => [p.handle, c.tonesOf(p)])),
  seo: Object.fromEntries(c.PRODUCTS.map(p => [p.handle, { it: c.seoNameOf(p,'it'), en: c.seoNameOf(p,'en') }])) };
writeFileSync('/home/claude/tools/catalog.json', JSON.stringify(out, null, 1));
console.log(c.PRODUCTS.length, Object.keys(out));
