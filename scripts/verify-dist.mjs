// Post-build checks for the AdSense content consolidation.
//
// Runs after `astro build` via the `postbuild` script, so checks that need the
// rendered output are caught even though the prebuild script runs too early.

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = process.cwd();
const dist = join(root, 'dist');
const failures = [];

function fail(message) {
  failures.push(message);
}

const htmlFiles = [];
function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full);
    else if (entry.endsWith('.html')) htmlFiles.push(full);
  }
}
walk(dist);

const internal = new Set();
const retiredPattern =
  /number-system-conversion-calculator-with-solution|number-system-conversion-pdf|international-numbering-system-food-additives|\/(es|fr|de|pt|it)\//;
const retiredText = [
  /INS codes?/i,
  /calculator, the tables, the PDF/i,
  /November 18, 2026/,
  /6 November 2026/,
];

let jsonLdBlocks = 0;
for (const file of htmlFiles) {
  const html = readFileSync(file, 'utf8');
  const name = relative(dist, file).replace(/\\/g, '/');

  for (const m of html.matchAll(/href="([^"]+)"/g)) {
    const href = m[1];
    if (!href.startsWith('/') || href.startsWith('//')) continue;
    const path = href.split('#')[0].split('?')[0];
    if (!path || path === '/') continue;
    if (/\.(png|svg|ico|webp|woff2|pdf|txt|xml|json|css|js)$/i.test(path)) continue;
    internal.add(path);
  }

  const h1Count = (html.match(/<h1\b/gi) || []).length;
  if (h1Count !== 1) fail(`${name}: expected exactly one H1, found ${h1Count}`);

  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    jsonLdBlocks++;
    try {
      JSON.parse(m[1]);
    } catch {
      fail(`${name}: invalid JSON-LD`);
    }
  }

  const text = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');
  for (const pattern of retiredText) {
    if (pattern.test(text)) fail(`${name}: still contains retired copy /${pattern.source}/`);
  }
  if (/agencyCta|Build a tool like this/.test(html)) {
    fail(`${name}: still contains the post-result agency block`);
  }
}

for (const path of internal) {
  const candidates = [
    join(dist, path.replace(/^\//, '')),
    join(dist, path.replace(/^\//, ''), 'index.html'),
    join(dist, path.replace(/\/$/, ''), 'index.html'),
    join(dist, path.replace(/^\//, '').replace(/\/$/, '') + '.html'),
  ];
  if (!candidates.some((c) => existsSync(c))) fail(`missing internal link target: ${path}`);
  if (retiredPattern.test(path)) fail(`internal link still points at a retired route: ${path}`);
}

const sitemap = readFileSync(join(dist, 'sitemap.xml'), 'utf8');
const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
if (sitemapUrls.length !== 10) fail(`sitemap should list 10 URLs, found ${sitemapUrls.length}`);
for (const url of sitemapUrls) {
  const path = new URL(url).pathname;
  const candidates = [join(dist, path.replace(/^\//, '')), join(dist, path.replace(/^\//, ''), 'index.html')];
  if (!candidates.some((c) => existsSync(c))) fail(`sitemap URL has no built page: ${url}`);
  if (retiredPattern.test(path)) fail(`sitemap still lists a retired route: ${url}`);
}

const pdf = join(dist, 'number-system-conversion-table.pdf');
if (!existsSync(pdf)) fail('the printable PDF is missing from dist');
else {
  const bytes = readFileSync(pdf);
  if (bytes.subarray(0, 4).toString() !== '%PDF') fail('the printable PDF is not a valid PDF');
  if (bytes.length < 10_000) fail(`the printable PDF looks truncated (${bytes.length} bytes)`);
}

const tablePage = readFileSync(join(dist, 'knowledge-catalog/number-system-conversion-table/index.html'), 'utf8');
if (!tablePage.includes('id="chart-63"')) fail('table page is missing the 0–63 PDF chart section');
if (!tablePage.includes('0–63')) fail('table page is missing the 0–63 chart copy');
const stepsPage = readFileSync(join(dist, 'knowledge-catalog/number-system-converter-with-steps/index.html'), 'utf8');
if (!stepsPage.includes('id="positional-expansion"') || !stepsPage.includes('id="fractions"')) {
  fail('worked-examples page is missing the merged method sections');
}

if (failures.length) {
  console.error('\nBuilt-output verification failed:');
  for (const failure of failures) console.error(`  ✗ ${failure}`);
  process.exit(1);
}

console.log(
  `✓ Built output verified (${htmlFiles.length} pages, ${internal.size} internal links, ${jsonLdBlocks} JSON-LD blocks, ${sitemapUrls.length} sitemap URLs).`,
);
