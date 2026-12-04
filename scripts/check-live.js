// Weekly check of the live site (audit T5.1 / T5.6), run by .github/workflows/monitor.yml or by hand:
//   node scripts/check-live.js [https://www.hydholidays.com]
// Plain HTTP requests only: no JavaScript runs, so Google Analytics never counts these as visits, and nothing is
// submitted (the enquiry API gets only a CORS preflight). About 100 small requests, a few at a time.
// Errors (exit code 1): a sitemap page that does not load, a missing security header, the enquiry API refusing our
// own site or allowing others. Warnings: setup steps still waiting on the owner (Amplify redirect rules, apex domain).
const BASE = (process.argv[2] || 'https://www.hydholidays.com').replace(/\/$/, '');
const API = 'https://hydholidays-website.vercel.app/api/enquiry';
const UA = { 'user-agent': 'hydholidays-site-monitor' };
const gh = !!process.env.GITHUB_ACTIONS;
let errors = 0, warnings = 0;
const say = (level, msg) => { level === 'error' ? errors++ : warnings++; console.log(gh ? `::${level}::${msg}` : `${level.toUpperCase()} ${msg}`); };
const get = (url, opt = {}) => fetch(url, { redirect: 'manual', headers: UA, ...opt });

(async () => {
  // 1. Every page in the sitemap loads (200), four at a time.
  const sitemap = await (await get(BASE + '/sitemap.xml')).text();
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].replace('https://www.hydholidays.com', BASE));
  if (urls.length < 50) say('error', `sitemap.xml lists only ${urls.length} pages`);
  for (let i = 0; i < urls.length; i += 4) await Promise.all(urls.slice(i, i + 4).map(async u => {
    try { const r = await get(u); if (r.status !== 200) say('error', `${u} returned ${r.status}`); await r.arrayBuffer(); }
    catch (e) { say('error', `${u} failed: ${e.message}`); }
  }));
  console.log(`Sitemap: ${urls.length} pages checked.`);

  // 2. Security and cache headers (customHttp.yml).
  const home = await get(BASE + '/');
  const want = ['strict-transport-security', 'x-content-type-options', 'x-frame-options', 'referrer-policy', 'permissions-policy'];
  for (const h of want) if (!home.headers.get(h)) say('error', `the home page is missing the ${h} header`);
  if (home.headers.get('content-security-policy')) console.log('CSP: enforced.');
  else if (home.headers.get('content-security-policy-report-only')) say('warning', 'the Content-Security-Policy is still report-only; enforce it once the browser console shows no reports (customHttp.yml)');
  else say('error', 'the home page has no Content-Security-Policy header');
  const html = await home.text();
  const css = (/href="(style\.css\?v=[^"]+)"/.exec(html) || [])[1];
  if (!css) say('warning', 'style.css is not fingerprinted (?v=) on the home page');
  else if (!/immutable/.test((await get(`${BASE}/${css}`)).headers.get('cache-control') || '')) say('warning', 'style.css is not served with a long immutable cache');

  // 3. Unknown pages answer 404, retired pages redirect, and the bare domain sends visitors to www.
  // (These depend on the Amplify console rules in scripts/amplify-rules.json and on the domain settings.)
  const missing = await get(`${BASE}/no-such-page-${Date.now()}.html`);
  if (missing.status !== 404) say('warning', `an unknown page returns ${missing.status}, not 404: paste scripts/amplify-rules.json into the Amplify console`);
  const retired = await get(BASE + '/visa.html');
  if (![301, 308].includes(retired.status)) say('warning', `retired page /visa.html returns ${retired.status}, not a permanent redirect: see scripts/amplify-rules.json`);
  try {
    const apex = await get('https://hydholidays.com/packages.html');
    const loc = apex.headers.get('location') || '';
    if (![301, 302, 307, 308].includes(apex.status) || !/^https:\/\/www\.hydholidays\.com\/packages\.html/.test(loc))
      say('warning', `https://hydholidays.com/packages.html returns ${apex.status}${loc ? ` to ${loc}` : ''}; it should redirect to the same page on www`);
  } catch (e) { say('warning', `the bare domain did not answer: ${e.message}`); }

  // 4. Enquiry API: CORS preflight only (nothing is sent). Our site allowed, other sites not.
  const pre = o => fetch(API, { method: 'OPTIONS', headers: { ...UA, origin: o, 'access-control-request-method': 'POST', 'access-control-request-headers': 'content-type' } });
  const ours = await pre('https://www.hydholidays.com');
  if (ours.headers.get('access-control-allow-origin') !== 'https://www.hydholidays.com') say('error', `the enquiry API does not allow www.hydholidays.com (status ${ours.status})`);
  const other = await pre('https://example.com');
  if (other.headers.get('access-control-allow-origin')) say('error', 'the enquiry API allows requests from other websites');

  console.log(`Live check of ${BASE}: ${errors} errors, ${warnings} warnings.`);
  process.exit(errors ? 1 : 0);
})().catch(e => { console.log(gh ? `::error::${e.message}` : e); process.exit(1); });
