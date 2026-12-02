// Release smoke tests: navigation, metadata, icons, discovery, package selection and enquiries.
// Enquiries are answered by a mock unless STAGING_ENQUIRY_URL points at a staging copy of api/enquiry,
// so no real enquiry reaches the team's inbox from a test run.
const { test, expect } = require('@playwright/test');
const fs = require('fs'), path = require('path');

const ROOT = path.join(__dirname, '..');
const SITE = 'https://www.hydholidays.com/';
const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8').match(/<loc>[^<]+/g).map(l => l.slice(5).replace(SITE, '/'));
const STAGING = process.env.STAGING_ENQUIRY_URL;
const isMobile = info => /mobile/.test(info.project.name);

// Mock the enquiry API (or forward to staging) and record what the page sends; collect analytics events.
async function setup(page, { fail = false } = {}) {
  const sent = [];
  await page.route(/googletagmanager|google-analytics/, r => r.fulfill({ status: 204, body: '' }));
  await page.route(/\/api\/enquiry/, async route => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type' } });
    sent.push(route.request().postDataJSON());
    if (STAGING && !fail) return route.continue({ url: STAGING });
    await new Promise(r => setTimeout(r, 400));
    return route.fulfill({ status: fail ? 500 : 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ ok: !fail }) });
  });
  // Interact only once app.js has run (it adds the enquiry dialog).
  const goto = page.goto.bind(page);
  page.goto = async (...a) => { const r = await goto(...a); await page.locator('dialog.enq-dlg').waitFor({ state: 'attached' }).catch(() => {}); return r; };
  return sent;
}
const events = page => page.evaluate(() => (window.dataLayer || []).map(e => [...e]).filter(e => e[0] === 'event'));

test.describe('pages and metadata', () => {
  test('every sitemap page has a unique title, description, one H1 and a matching canonical', async ({ page }, info) => {
    test.skip(info.project.name !== 'chromium', 'metadata is browser independent');
    const titles = new Map(), descs = new Map();
    for (const url of sitemap) {
      const res = await page.goto(url);
      expect(res.status(), url).toBe(200);
      const m = await page.evaluate(() => ({ title: document.title, desc: document.querySelector('meta[name=description]')?.content || '',
        h1: document.querySelectorAll('h1').length, canonical: document.querySelector('link[rel=canonical]')?.href,
        icons: ['link[rel=icon][type="image/svg+xml"]', 'link[rel=icon][href$=".ico"]', 'link[rel=apple-touch-icon]'].every(s => document.querySelector(s)) }));
      expect(m.h1, `${url} H1 count`).toBe(1);
      expect(m.title.length, `${url} title "${m.title}"`).toBeLessThanOrEqual(70);
      expect(m.desc.length, `${url} description`).toBeGreaterThan(50);
      expect(m.desc.length, `${url} description`).toBeLessThanOrEqual(165);
      expect(m.canonical, `${url} canonical`).toBe(SITE + url.replace(/^\//, ''));
      expect(m.icons, `${url} icon links`).toBe(true);
      expect(titles.has(m.title), `${url} duplicate title of ${titles.get(m.title)}`).toBe(false);
      expect(descs.has(m.desc), `${url} duplicate description of ${descs.get(m.desc)}`).toBe(false);
      titles.set(m.title, url); descs.set(m.desc, url);
    }
  });

  test('favicon and app icon files are served with the right types', async ({ request }) => {
    for (const [p, type] of [['/favicon.svg', 'image/svg+xml'], ['/favicon.ico', 'image/'], ['/apple-touch-icon.png', 'image/png'], ['/site.webmanifest', 'application/'], ['/images/brand/icon-512.png', 'image/png']]) {
      const r = await request.get(p);
      expect(r.status(), p).toBe(200);
      expect(r.headers()['content-type'], p).toContain(type);
    }
    const png = await (await request.get('/apple-touch-icon.png')).body();
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([180, 180]);
  });

  test('main navigation reaches every section', async ({ page }, info) => {
    await setup(page);
    await page.goto('/');
    for (const [name, url] of [['Tour packages', /packages\.html/], ['Hotels & transfers', /hotels\.html/], ['Trip planner', /travel-assistant\.html/], ['Blog', /blog\.html/], ['About', /about\.html/], ['Contact', /contact\.html/]]) {
      if (isMobile(info)) await page.getByRole('button', { name: 'Menu' }).click();
      await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name, exact: true }).click();
      await expect(page).toHaveURL(url);
      await expect(page.locator('h1')).toHaveCount(1);
    }
  });

  test('unknown addresses get the branded 404 page', async ({ page }) => {
    const res = await page.goto('/no-such-page/deeper.html');
    expect(res.status()).toBe(404);
    await expect(page.locator('h1')).toHaveText("We couldn't find that page");
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex');
    await page.getByRole('link', { name: 'Domestic packages' }).first().click();
    await expect(page).toHaveURL(/packages\.html\?r=in/);
  });
});

test.describe('finding a trip', () => {
  test('homepage states the offer and where trips start', async ({ page }) => {
    await setup(page);
    await page.goto('/');
    await expect(page.locator('h1')).toHaveText('Domestic & International Tour Packages from Hyderabad');
    await expect(page.getByRole('link', { name: 'Explore Tour Packages' })).toBeVisible();
    await expect(page.getByText('Where trips start:')).toBeVisible();
  });

  test('domestic search carries month and travellers into the enquiry', async ({ page }) => {
    await setup(page);
    await page.goto('/');
    await page.selectOption('#qs-to', 'Kerala');
    const month = await page.inputValue('#qs-month');
    await page.selectOption('#qs-pax', '2 adults, 2 children');
    await page.getByRole('button', { name: 'Find packages' }).click();
    await expect(page).toHaveURL(/packages\.html\?q=Kerala&r=in/);
    const card = page.locator('#pkgs-list .pkg').first();
    await expect(card.locator('h3')).toHaveText('Kerala');
    await card.getByRole('button', { name: '6N/7D' }).click();
    await page.locator('#pkgs-list .pkg').first().getByRole('button', { name: 'Enquire' }).click();
    await expect(page.locator('#dq-title')).toContainText('6N/7D');
    await expect(page.locator('#dq-month')).toHaveValue(month);
    await expect(page.locator('#dq-pax')).toHaveValue('2 adults, 2 children');
  });

  test('international search, empty search message and Back keeps the tab', async ({ page }) => {
    await setup(page);
    await page.goto('/');
    await page.getByRole('tab', { name: 'International' }).click();
    await expect(page.getByRole('tab', { name: 'International' })).toHaveAttribute('aria-selected', 'true');
    await page.getByRole('button', { name: 'Find packages' }).click();
    await expect(page.locator('#qs-err')).toBeVisible();
    await page.selectOption('#qs-to', 'Europe');
    await page.getByRole('button', { name: 'Find packages' }).click();
    await expect(page.locator('#pkgs-list .pkg')).not.toHaveCount(0);
    expect(await page.locator('#pkgs-list .pkg').count()).toBeGreaterThan(10);
    await page.goBack();
    await expect(page.getByRole('tab', { name: 'International' })).toHaveAttribute('aria-selected', 'true');
  });

  test('tabs work with the keyboard', async ({ page }) => {
    await setup(page);
    await page.goto('/');
    await page.getByRole('tab', { name: 'Domestic' }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: 'International' })).toBeFocused();
    await expect(page.getByRole('tab', { name: 'International' })).toHaveAttribute('aria-selected', 'true');
  });

  test('filters narrow the list, stay in the URL and survive a reload', async ({ page }, info) => {
    await setup(page);
    await page.goto('/packages.html');
    if (isMobile(info)) await page.getByRole('button', { name: 'Filters' }).click();
    await page.locator('label.chip', { hasText: 'Up to 4 nights' }).click();
    await page.locator('label.chip', { hasText: 'International' }).click();
    await expect(page).toHaveURL(/r=intl/);
    await expect(page).toHaveURL(/dur=short/);
    const badges = await page.locator('#pkgs-list .badge').allTextContents();
    expect(badges.length).toBeGreaterThan(0);
    for (const b of badges) expect(parseInt(b, 10), b).toBeLessThanOrEqual(4);
    await page.reload();
    await expect(page.locator('input[name=dur][value=short]')).toBeChecked();
    await page.goto('/packages.html?q=Maldives');
    await expect(page.locator('#empty')).toBeVisible();
    await page.locator('#empty-enq').click();
    await expect(page.locator('#dq-dest')).toHaveValue('Maldives');
  });

  test('package page shows start, price basis, inclusions, season and cancellation', async ({ page }) => {
    await setup(page);
    await page.goto('/kashmir-5n6d-tour-package.html');
    const facts = page.locator('.facts');
    await expect(facts).toContainText('Srinagar');
    await expect(facts).toContainText('per person, twin sharing');
    await expect(facts).toContainText('3-star hotels');
    await expect(page.locator('#included ~ .two')).toContainText('Travel from Hyderabad to Srinagar');
    await expect(page.locator('#included ~ .two .cross')).not.toContainText('dinner');
    await expect(page.locator('#dates ~ ul').first()).toContainText('Best time');
    await expect(page.locator('table.cancel')).toContainText('45 days or more');
    await page.getByRole('button', { name: 'Enquire about this trip' }).click();
    await expect(page.locator('#dq-title')).toHaveText('Kashmir Highlights · 5N/6D');
    const ev = await events(page);
    expect(ev.some(e => e[1] === 'view_item')).toBe(true);
  });
});

test.describe('enquiries', () => {
  test('validation marks each field and nothing is sent', async ({ page }) => {
    const sent = await setup(page);
    await page.goto('/goa-4n5d-tour-package.html');
    await page.getByRole('button', { name: 'Enquire about this trip' }).click();
    await page.getByRole('button', { name: 'Send enquiry' }).click();
    await expect(page.locator('#dq-name')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#dq-phone')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#dq-name')).toBeFocused();
    await page.fill('#dq-name', 'QA Test');
    await page.fill('#dq-phone', '12345');
    await page.getByRole('button', { name: 'Send enquiry' }).click();
    await expect(page.locator('#dq-phone-e')).toBeVisible();
    expect(sent.length).toBe(0);
  });

  test('a family enquiry with an overseas number is sent once and confirmed', async ({ page }) => {
    const sent = await setup(page);
    await page.goto('/kerala-4n5d-tour-package.html');
    await page.getByRole('button', { name: 'Enquire about this trip' }).click();
    await page.fill('#dq-name', 'QA Test Family');
    await page.selectOption('#dq-cc', '+971');
    await page.fill('#dq-phone', '50 123 4567');
    await page.selectOption('#dq-pax', '2 adults, 1 child');
    await page.fill('#dq-msg', 'QA TEST, please ignore. Child aged 6.');
    await page.getByRole('button', { name: 'Send enquiry' }).dblclick();
    await expect(page.locator('#dq-ok')).toBeVisible();
    expect(sent.length).toBe(1);
    expect(sent[0].phone).toBe('+971 50 123 4567');
    expect(sent[0].enquiry).toBe('Kerala Highlights · 4N/5D');
    expect(sent[0].travellers).toBe('2 adults, 1 child');
    const ev = JSON.stringify(await events(page));
    expect(ev).toContain('generate_lead');
    expect(ev).not.toMatch(/QA Test|50 123|4567/);
  });

  test('a failed send keeps the details and offers WhatsApp', async ({ page }) => {
    await setup(page, { fail: true });
    await page.goto('/');
    await page.getByRole('link', { name: 'Plan My Trip', exact: true }).click();
    await page.fill('#dq-name', 'QA Solo');
    await page.fill('#dq-phone', '98765 43210');
    await page.fill('#dq-dest', 'Ladakh');
    await page.getByRole('button', { name: 'Send enquiry' }).click();
    await expect(page.locator('#dq-fail')).toBeVisible();
    await expect(page.locator('#dq-wa')).toHaveAttribute('href', /wa\.me\/917075040406\?text=.*Ladakh/);
    expect(JSON.stringify(await events(page))).not.toContain('generate_lead');
  });
});

test.describe('mobile', () => {
  test('call and WhatsApp bar never covers page content', async ({ page }, info) => {
    test.skip(!isMobile(info), 'phones only');
    await setup(page);
    for (const url of ['/', '/kashmir-5n6d-tour-package.html', '/contact.html']) {
      await page.goto(url);
      await expect(page.getByRole('link', { name: 'Call us on +91 70750 40406' })).toBeVisible();
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      const gap = await page.evaluate(() => document.querySelector('.mbar').getBoundingClientRect().top - document.querySelector('footer').getBoundingClientRect().bottom);
      expect(gap, url).toBeGreaterThanOrEqual(-1);
    }
  });
});
