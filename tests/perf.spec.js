// Lab performance check for 7 page types (audit T5.2), run weekly against the live site by
// .github/workflows/monitor.yml. Skipped unless PERF=1:
//   PERF=1 BASE_URL=https://www.hydholidays.com npx playwright test perf.spec.js --project=mobile-chrome
// Phone emulation with a slow network and a 4x slower CPU (close to Lighthouse's mobile settings); each page is
// loaded 3 times in a fresh browser context and the median is reported. Largest Contentful Paint over 2.5 s or
// more than 1 MB transferred is reported as a warning in the job summary. Lab numbers on shared CI machines vary,
// so this reports rather than fails; compare with earlier weeks' summaries.
// Google Analytics is blocked, so the runs never count as visits.
const { test } = require('@playwright/test');
const fs = require('fs');

const PAGES = { Home: '/', Packages: '/packages.html', 'Package page': '/kashmir-5n6d-tour-package.html',
  'Destination hub': '/kashmir-tour-packages-from-hyderabad.html', Blog: '/blog.html', Contact: '/contact.html', Hotels: '/hotels.html' };
const RUNS = 3, LCP_MS = 2500, BYTES = 1_000_000;
const GA = /googletagmanager|google-analytics|doubleclick|google\.[a-z.]+\/(ads|ccm|pagead)/;
const median = a => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];

test('lab performance of 7 page types (median of 3)', async ({ browser }, info) => {
  test.skip(!process.env.PERF || info.project.name !== 'mobile-chrome', 'set PERF=1 and use --project=mobile-chrome');
  test.setTimeout(10 * 60_000);
  const rows = [];
  for (const [name, url] of Object.entries(PAGES)) {
    const lcp = [], bytes = [];
    for (let i = 0; i < RUNS; i++) {
      const ctx = await browser.newContext({ ...info.project.use });
      await ctx.route(GA, r => r.abort());
      const page = await ctx.newPage();
      const cdp = await ctx.newCDPSession(page);
      await cdp.send('Network.enable');
      await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 });
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      let total = 0;
      cdp.on('Network.loadingFinished', e => { total += e.encodedDataLength; });
      await page.goto(url, { waitUntil: 'load' });
      await page.waitForTimeout(1500);
      lcp.push(await page.evaluate(() => new Promise(res => {
        new PerformanceObserver(l => { const e = l.getEntries(); res(e.length ? e[e.length - 1].startTime : 0); }).observe({ type: 'largest-contentful-paint', buffered: true });
        setTimeout(() => res(0), 3000);
      })));
      bytes.push(total);
      await ctx.close();
    }
    rows.push({ name, url, lcp: Math.round(median(lcp)), kb: Math.round(median(bytes) / 1024) });
  }
  const flag = r => (r.lcp > LCP_MS ? ' ⚠️ LCP' : '') + (r.kb * 1024 > BYTES ? ' ⚠️ size' : '');
  const table = ['| Page | LCP (median of 3) | Transferred |', '|---|---|---|',
    ...rows.map(r => `| [${r.name}](${r.url}) | ${(r.lcp / 1000).toFixed(2)} s${flag(r)} | ${r.kb} KB |`)].join('\n');
  console.log(table);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,
    `## Lab performance, phone emulation (slow 4G, 4x CPU)\n\nTarget: LCP at most ${LCP_MS / 1000} s.\n\n${table}\n`);
  for (const r of rows) if (flag(r)) console.log(`::warning::${r.name} (${r.url}): LCP ${(r.lcp / 1000).toFixed(2)} s, ${r.kb} KB`);
});
