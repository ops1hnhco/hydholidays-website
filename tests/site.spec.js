// Whole-site checks on every page (audit T5.1): run once, in the chromium project.
// For each top-level page and blog post:
//   - loads with status 200 and no JavaScript errors
//   - no Content-Security-Policy violations: the policy from customHttp.yml is enforced here (in production it is
//     report-only until it is switched on), so a changed inline script or a new third-party file shows up here first
//   - axe: no serious or critical accessibility violations, at desktop width and at 320px
//   - nothing wider than a 320px phone screen
//   - every JSON-LD block parses; indexable pages have a title, a description, a canonical URL and one h1
// Then every internal link, image, stylesheet and script found on the pages must return 200.
// Google Analytics is blocked, so test runs never count as visits.
const { test, expect } = require('@playwright/test');
const fs = require('fs'), path = require('path');

const root = path.join(__dirname, '..');
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const SITE = 'https://www.hydholidays.com/';
const GA = /googletagmanager|google-analytics|doubleclick|google\.[a-z.]+\/(ads|ccm|pagead)/;
const pages = [...fs.readdirSync(root).filter(f => f.endsWith('.html')).sort(),
  ...fs.readdirSync(path.join(root, 'blog')).filter(f => f.endsWith('.html')).sort().map(f => 'blog/' + f)];
// upgrade-insecure-requests would send the local http:// server's files to https://, so it is left out here.
const CSP = (/key: 'Content-Security-Policy(?:-Report-Only)?'\s*\n\s*value: "([^"]+)"/.exec(fs.readFileSync(path.join(root, 'customHttp.yml'), 'utf8')) || [])[1];
const csp = CSP && CSP.replace(/;\s*upgrade-insecure-requests/, '');

const CHUNKS = 4;
test.describe.configure({ mode: 'parallel' });

test.describe('whole site', () => {
  test.beforeEach(async ({ page }, info) => {
    test.skip(info.project.name !== 'chromium', 'whole-site checks run once, in Chromium');
    await page.route(GA, r => r.abort());
    // Enforce the site's CSP on HTML pages and record violations.
    await page.route(u => /(\.html|\/)$/.test(u.pathname), async r => {
      const res = await r.fetch();
      await r.fulfill({ response: res, headers: { ...res.headers(), 'content-security-policy': csp } });
    });
    await page.addInitScript(() => { window.__csp = []; document.addEventListener('securitypolicyviolation', e => window.__csp.push(`${e.effectiveDirective} ${e.blockedURI || 'inline'}`)); });
  });

  test('customHttp.yml has a Content-Security-Policy', async ({}, info) => {
    test.skip(info.project.name !== 'chromium', 'once');
    expect(csp, 'CSP value not found in customHttp.yml').toBeTruthy();
  });

  for (let k = 0; k < CHUNKS; k++) {
    const mine = pages.filter((p, i) => i % CHUNKS === k);
    test(`pages ${k + 1} of ${CHUNKS}: errors, CSP, accessibility, 320px layout, metadata and links`, async ({ page }) => {
      test.setTimeout(mine.length * 15_000 + 60_000);
      const problems = [], links = new Set();
      let errors = [];
      page.on('pageerror', e => errors.push(e.message));
      // evaluate(), not a script tag: the enforced CSP would (rightly) block an inline script
      const axe = async () => { await page.evaluate(AXE);
        return page.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] })).violations
          .filter(v => v.impact === 'serious' || v.impact === 'critical').map(v => `${v.id} at ${v.nodes[0].target.join(' ')}`)); };

      for (const f of mine) {
        errors = [];
        await page.setViewportSize({ width: 1280, height: 900 });
        const res = await page.goto('/' + f, { waitUntil: 'load' });
        if (!res || res.status() !== 200) { problems.push(`${f}: status ${res && res.status()}`); continue; }
        await page.waitForTimeout(150);
        const info = await page.evaluate(() => {
          const json = [...document.querySelectorAll('script[type="application/ld+json"]')].map(s => { try { JSON.parse(s.textContent); return null; } catch (e) { return e.message; } }).filter(Boolean);
          const meta = n => (document.querySelector(`meta[name="${n}"]`) || {}).content || '';
          // resolved the way the browser does (blog posts have a <base href>); same-site only
          const urls = [...document.querySelectorAll('a[href], link[href], img[src], script[src], source[srcset]')]
            .map(e => { const raw = e.getAttribute('href') || e.getAttribute('src') || (e.getAttribute('srcset') || '').split(/[ ,]/)[0];
              if (!raw || /^(#|tel:|mailto:|data:|javascript:)/i.test(raw)) return null;
              const u = new URL(raw, document.baseURI); return u.origin === location.origin ? u.pathname : null; })
            .filter(Boolean);
          return { json, title: document.title.trim(), desc: meta('description'), robots: meta('robots'), h1: document.querySelectorAll('h1').length,
            canonical: (document.querySelector('link[rel="canonical"]') || {}).href || '', urls, csp: window.__csp };
        });
        for (const u of info.urls) links.add(u);
        if (info.json.length) problems.push(`${f}: JSON-LD does not parse: ${info.json.join('; ')}`);
        if (!/noindex/.test(info.robots) && f !== '404.html') {
          if (!info.title) problems.push(`${f}: no title`);
          if (!info.desc) problems.push(`${f}: no meta description`);
          if (info.h1 !== 1) problems.push(`${f}: ${info.h1} h1 elements`);
          const want = f === 'index.html' ? SITE : SITE + f;
          if (info.canonical !== want) problems.push(`${f}: canonical ${info.canonical || 'missing'}, expected ${want}`);
        }
        for (const v of await axe()) problems.push(`${f} (desktop): accessibility ${v}`);

        await page.setViewportSize({ width: 320, height: 740 });
        await page.waitForTimeout(150);
        const wide = await page.evaluate(() => {
          if (document.documentElement.scrollWidth <= innerWidth) return '';
          const e = [...document.querySelectorAll('body *')].find(e => { const b = e.getBoundingClientRect(); return b.width && b.right > innerWidth + 1 && getComputedStyle(e).position !== 'fixed' && !e.closest('.tbl'); });
          return `${document.documentElement.scrollWidth}px wide${e ? `, e.g. ${e.tagName.toLowerCase()}.${[...e.classList].join('.')}` : ''}`;
        });
        if (wide) problems.push(`${f}: wider than a 320px screen (${wide})`);
        for (const v of await axe()) problems.push(`${f} (320px): accessibility ${v}`);

        const cspNow = await page.evaluate(() => window.__csp);
        if (cspNow.length) problems.push(`${f}: blocked by the CSP: ${[...new Set(cspNow)].join(', ')}`);
        if (errors.length) problems.push(`${f}: JavaScript error: ${errors.join('; ')}`);
      }

      for (const p of links) {
        const r = await page.request.get(p, { maxRedirects: 0 });
        if (r.status() !== 200) problems.push(`broken link or file: ${p} (${r.status()})`);
      }
      expect(problems, problems.join('\n')).toEqual([]);
    });
  }
});
