// Structural checks for the AdSense content consolidation.
//
// Run by `npm run build` (prebuild). Fails the build if a retired guide page,
// dead internal link, locale duplicate, or removed promotional block returns.
//
// The December 2026 AdSense content review reduced the guide set to three
// genuinely distinct pages and removed the auto-translated locale homes.

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const failures = [];

function check(condition, message) {
  if (!condition) failures.push(message);
}

function read(relativePath) {
  return readFileSync(resolve(root, relativePath), 'utf8');
}

function walk(relativeDir, extension) {
  const files = [];
  const absolute = resolve(root, relativeDir);
  for (const entry of readdirSync(absolute)) {
    const full = join(absolute, entry);
    if (statSync(full).isDirectory()) {
      files.push(...walk(join(relativeDir, entry), extension));
    } else if (entry.endsWith(extension)) {
      files.push(join(relativeDir, entry).replace(/\\/g, '/'));
    }
  }
  return files;
}

const removedSlugs = [
  'number-system-conversion-calculator-with-solution',
  'number-system-conversion-pdf',
  'international-numbering-system-food-additives',
];

const keptSlugs = [
  'number-system-converter-with-steps',
  'number-system-conversion-table',
  'base-converter-calculator',
];

// ── 1. Retired guide pages must not exist ────────────────────────────────────
for (const slug of removedSlugs) {
  check(
    !existsSync(resolve(root, `src/pages/knowledge-catalog/${slug}.astro`)),
    `Retired guide still exists: ${slug}.astro`,
  );
}

// ── 2. Guide data holds exactly the kept set ─────────────────────────────────
const guides = read('src/data/guides.ts');
const slugMatches = [...guides.matchAll(/slug:\s*'([^']+)'/g)].map((m) => m[1]);
check(
  slugMatches.length === keptSlugs.length,
  `Expected ${keptSlugs.length} guides, found ${slugMatches.length}: ${slugMatches.join(', ')}`,
);
for (const slug of keptSlugs) {
  check(slugMatches.includes(slug), `Guide data is missing ${slug}`);
}
for (const slug of removedSlugs) {
  check(!slugMatches.includes(slug), `Guide data still lists retired slug ${slug}`);
}
check(
  !guides.includes('exact-match'),
  'Guide data still describes the retired exact-match keyword strategy',
);

// ── 3. No page, layout, data or public file links to a retired slug ──────────
const sourceFiles = [
  ...walk('src/pages', '.astro'),
  ...walk('src/layouts', '.astro'),
  ...walk('src/components', '.astro'),
  ...walk('src/data', '.ts'),
  ...walk('src/i18n', '.ts'),
  'public/llms.txt',
  'public/llms-full.txt',
  'public/sitemap.xml',
  'public/_redirects',
];
for (const file of sourceFiles) {
  if (!existsSync(resolve(root, file))) continue;
  const body = read(file);
  for (const slug of removedSlugs) {
    check(
      !body.includes(`/knowledge-catalog/${slug}/`),
      `${file} still links to retired guide ${slug}`,
    );
  }
}

// ── 4. Sitemap is English-only and matches the guide set ─────────────────────
const sitemap = read('public/sitemap.xml');
for (const prefix of ['/es/', '/fr/', '/de/', '/pt/', '/it/']) {
  check(!sitemap.includes(`>https://numbersystemconverter.com${prefix}<`), `Sitemap still lists ${prefix}`);
}
for (const slug of keptSlugs) {
  check(sitemap.includes(`/knowledge-catalog/${slug}/`), `Sitemap is missing ${slug}`);
}
check(sitemap.includes('https://numbersystemconverter.com/about/'), 'Sitemap is missing /about/');
check(sitemap.includes('https://numbersystemconverter.com/privacy-policy/'), 'Sitemap is missing /privacy-policy/');
check(
  /<loc>https:\/\/numbersystemconverter\.com\/editorial-policy\/<\/loc>\s*<lastmod>2026-12-11<\/lastmod>/.test(sitemap),
  'Sitemap editorial-policy lastmod must match the page review date (2026-12-11)',
);

// ── 5. Locale home route is gone ─────────────────────────────────────────────
check(
  !existsSync(resolve(root, 'src/pages/[lang]/index.astro')),
  'Locale home route still exists: src/pages/[lang]/index.astro',
);
const routing = read('src/i18n/routing.ts');
check(
  /translatedPaths\s*=\s*new Set<string>\(\s*\)/.test(routing),
  'translatedPaths must be empty so no hreflang/switcher points at deleted locale pages',
);

// ── 6. Retired slugs 301 to the consolidated pages ───────────────────────────
const middleware = read('functions/_middleware.js');
check(
  middleware.includes('/knowledge-catalog/number-system-conversion-calculator-with-solution'),
  'Middleware is missing the calculator-with-solution redirect',
);
check(
  middleware.includes('/knowledge-catalog/number-system-conversion-pdf'),
  'Middleware is missing the conversion-pdf redirect',
);
check(
  middleware.includes('/knowledge-catalog/international-numbering-system-food-additives'),
  'Middleware is missing the INS guide redirect',
);
const redirects = read('public/_redirects');
check(
  redirects.includes('/knowledge-catalog/number-system-conversion-calculator-with-solution https://numbersystemconverter.com/knowledge-catalog/number-system-converter-with-steps/'),
  '_redirects must send the calculator-with-solution path straight to the worked-examples guide',
);
check(
  redirects.includes('/knowledge-catalog/number-system-conversion-pdf https://numbersystemconverter.com/knowledge-catalog/number-system-conversion-table/'),
  '_redirects must send the conversion-pdf path straight to the table page',
);
check(
  redirects.includes('/knowledge-catalog/international-numbering-system-food-additives https://numbersystemconverter.com/knowledge-catalog/'),
  '_redirects must send the INS path to the catalog',
);
for (const locale of ['es', 'fr', 'de', 'pt', 'it']) {
  check(
    redirects.includes(`/${locale} https://numbersystemconverter.com/ 301`),
    `_redirects is missing the /${locale} redirect`,
  );
}

// ── 7. Agency self-promo block is out of the converter results ───────────────
const home = read('src/pages/index.astro');
check(!home.includes('agencyCta'), 'Home page still renders the post-result agency CTA');
check(!home.includes('dismissAgencyCta'), 'Home page still wires the agency CTA dismissal');
check(!home.includes('Build a tool like this'), 'Home page still contains the agency CTA copy');

// ── 8. Headings avoid the repeated exact-match phrase ────────────────────────
const catalog = read('src/pages/knowledge-catalog.astro');
const h1s = [
  ...home.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g),
  ...catalog.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g),
].map((m) => m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim());
for (const h1 of h1s) {
  check(
    !/^\s*number system converter\b/i.test(h1),
    `Home/catalog H1 still opens with the exact-match phrase: "${h1}"`,
  );
}

// ── 9. Retired topics and dates are gone from the surviving copy ─────────────
check(
  !home.includes('INS codes'),
  'Home page still advertises the retired INS guide',
);
const editorial = read('src/pages/editorial-policy.astro');
check(!/\bINS\b/.test(editorial), 'Editorial policy still references INS content');
check(
  editorial.includes('11 December 2026') && editorial.includes('Reviewed: December 11, 2026'),
  'Editorial policy visible review dates must match siteLastUpdated',
);
const privacy = read('src/pages/privacy-policy.astro');
check(
  privacy.includes('December 11, 2026'),
  'Privacy policy visible update date must match the sitemap',
);
const tablePage = read('src/pages/knowledge-catalog/number-system-conversion-table.astro');
check(
  tablePage.includes('id="chart-63"') && tablePage.includes('<BaseTable to={63}'),
  'Table page must publish the PDF 0–63 chart as accessible HTML',
);
check(
  existsSync(resolve(root, 'public/number-system-conversion-table.pdf')),
  'The printable PDF is missing from public/',
);

// ── Report ──────────────────────────────────────────────────────────────────
if (failures.length > 0) {
  console.error('\nAdSense structure verification failed:');
  for (const failure of failures) console.error(`  ✗ ${failure}`);
  process.exit(1);
}

console.log(
  `✓ AdSense structure verified (${keptSlugs.length} guides, English-only sitemap, no promo block, redirects present).`,
);
