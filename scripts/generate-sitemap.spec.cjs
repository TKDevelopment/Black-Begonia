const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {
  buildSitemap,
  createSitemap,
  deduplicateRoutes,
  getPortfolioRoutes,
  getWorkshopRoutes,
  workshopRoutesFromRows,
} = require('./generate-sitemap.cjs');

const today = '2026-07-30';
const rows = [
  { slug: 'open-event', lifecycleStatus: 'series', seoStatus: 'index', lastmod: '2026-07-28T14:00:00Z' },
  { slug: 'open-event/2026-08-15', lifecycleStatus: 'published_open', seoStatus: 'index', lastmod: '2026-07-28T14:00:00Z' },
  { slug: 'past-event/2026-06-10', lifecycleStatus: 'completed', seoStatus: 'index', lastmod: '2026-06-10T12:00:00Z' },
  { slug: 'cancelled-event/2026-05-01', lifecycleStatus: 'cancelled', seoStatus: 'noindex', lastmod: '2026-05-01T12:00:00Z' },
  { slug: 'expired-event', lifecycleStatus: 'cancelled', seoStatus: 'redirect', lastmod: '2025-01-01T12:00:00Z' },
  { slug: 'draft-event', lifecycleStatus: 'draft', seoStatus: 'index', lastmod: '2026-07-01T12:00:00Z' },
  { slug: 'status?token=secret', lifecycleStatus: 'published_open', seoStatus: 'index', lastmod: '2026-07-01T12:00:00Z' },
];
const workshopRoutes = workshopRoutesFromRows(rows, today);
assert.deepEqual(workshopRoutes.map((route) => route.url), [
  '/workshops/open-event/',
  '/workshops/open-event/2026-08-15/',
  '/workshops/past-event/2026-06-10/',
]);
assert.ok(
  !workshopRoutes.some((route) => route.url.includes('cancelled-event')),
  'noindex workshops are excluded',
);
assert.equal(workshopRoutes[0].lastmod, '2026-07-28');
assert.equal(
  workshopRoutes.find((route) => route.url === '/workshops/past-event/2026-06-10/').priority,
  '0.65',
);

const deduped = deduplicateRoutes([
  ...workshopRoutes,
  { url: '/workshops/open-event/', priority: '0.76', lastmod: '2026-07-29' },
]);
assert.equal(deduped.filter((route) => route.url === '/workshops/open-event/').length, 1);
assert.equal(deduped.find((route) => route.url === '/workshops/open-event/').lastmod, '2026-07-29');
assert.match(createSitemap(deduped), /<lastmod>2026-07-29<\/lastmod>/);

(async () => {
  const requested = [];
  const fetched = await getWorkshopRoutes(
    { SUPABASE_URL: 'https://example.supabase.co', SUPABASE_ANON_KEY: 'anon' },
    async (url) => {
      requested.push(url);
      return { ok: true, json: async () => rows };
    },
    today,
  );
  assert.deepEqual(fetched, workshopRoutes);
  assert.equal(requested[0], 'https://example.supabase.co/rest/v1/rpc/get_public_workshop_sitemap');

  const env = { SUPABASE_URL: 'https://example.supabase.co', SUPABASE_ANON_KEY: 'anon' };
  const failingFetch = async () => ({ ok: false, status: 503, json: async () => [] });
  await assert.rejects(() => getWorkshopRoutes(env, failingFetch, today), /workshop URLs/);
  await assert.rejects(() => getPortfolioRoutes(env, failingFetch, today), /portfolio galleries/);
  await assert.rejects(() => getPortfolioRoutes({ SUPABASE_URL: env.SUPABASE_URL }, failingFetch, today), /SUPABASE_ANON_KEY/);
  assert.deepEqual(await getWorkshopRoutes({}, failingFetch, today), []);
  assert.deepEqual(await getPortfolioRoutes({}, failingFetch, today), []);

  const outputPath = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'sitemap-')), 'sitemap.xml');
  const galleries = [{ slug: 'avery-bloom', created_at: '2026-05-01T00:00:00Z', is_active: true }];
  const { routes } = await buildSitemap({
    env,
    now: new Date('2026-07-30T00:00:00Z'),
    outputPath,
    fetchImpl: async (url) => ({
      ok: true,
      json: async () => (url.includes('portfolio_galleries') ? galleries : rows),
    }),
  });
  const xml = fs.readFileSync(outputPath, 'utf8');
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  assert.equal(locs.length, routes.length);
  assert.ok(locs.length > 20);
  for (const loc of locs) assert.ok(loc.endsWith('/'), `loc without trailing slash: ${loc}`);
  assert.ok(locs.includes('https://blackbegoniaflorals.com/'));
  assert.ok(locs.includes('https://blackbegoniaflorals.com/about/'));
  assert.ok(locs.includes('https://blackbegoniaflorals.com/portfolio/avery-bloom/'));
  assert.ok(locs.includes('https://blackbegoniaflorals.com/locations/newport-ri-wedding-florist/'));

  console.log('Workshop sitemap assertions passed.');
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
