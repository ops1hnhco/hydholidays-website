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
// Every test: never send page views or events to the real Google Analytics property.
test.beforeEach(async ({ page }) => {
  await page.route(/googletagmanager|google-analytics|doubleclick|google\.[a-z.]+\/(ads|ccm|pagead)/, r => r.fulfill({ status: 204, body: '' }));
});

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
  test('homepage states the offer and where trips start', async ({ page }, info) => {
    await setup(page);
    await page.goto('/');
    await expect(page.locator('h1')).toHaveText('Your next holiday starts here');
    await expect(page.locator('.hm-kicker')).toHaveText('Tour packages from Hyderabad');
    await expect(page.locator('.hero .lead')).toContainText('planned by our team in Kukatpally');
    // the trip finder comes first: Find packages is the main action, Help me choose the secondary one
    await expect(page.locator('#qs-go')).toHaveText('Find packages');
    await expect(page.getByRole('link', { name: 'Help me choose' })).toHaveAttribute('href', '#choose');
    await expect(page.locator('#qs-month')).toBeVisible();
    await expect(page.locator('label[for=qs-month]')).toContainText('for your quote');
    await expect(page.locator('label[for=qs-pax]')).toContainText('for your quote');
    if (isMobile(info)) {
      // Phones: the destination picker is on the first screen, above the bottom bar.
      const to = await page.locator('#qs-to').boundingBox(), bar = await page.locator('.mbar').boundingBox();
      expect(to.y + to.height).toBeLessThanOrEqual(bar.y);
      await expect(page.locator('header .bn-short')).toHaveText('HydHolidays');
    }
    await expect(page.locator('header .brand')).toHaveAccessibleName(/Hyderabad Holidays Co\./);
    await expect(page.locator('.starts-note')).toContainText('Travel from Hyderabad to the start');
    await expect(page.locator('header .brand img.seal')).toHaveAttribute('src', /seal\.png/);
    await expect(page.locator('header .brand')).toHaveAttribute('href', './');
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

  test('"Popular this season" follows the Domestic / International tab', async ({ page }) => {
    await setup(page);
    await page.goto('/');
    const badges = () => page.locator('#pkgs .pkg').evaluateAll(a => a.map(x => x.dataset.r === 'in' ? 'India' : 'International'));
    await expect(page.locator('#pkgs .pkg')).toHaveCount(6);
    expect((await badges()).every(b => b.endsWith('India'))).toBe(true);
    await expect(page.locator('#pkgs-all')).toHaveAttribute('href', 'packages.html?r=in');
    await page.getByRole('tab', { name: 'International' }).click();
    await expect(page.locator('#pkgs .pkg').first().locator('h3')).toHaveText('Thailand');
    await expect(page.locator('#pkgs .pkg')).toHaveCount(6);
    expect((await badges()).every(b => b.endsWith('International'))).toBe(true);
    await expect(page.locator('#pkgs-all')).toHaveAttribute('href', 'packages.html?r=intl');
    await page.getByRole('tab', { name: 'Domestic' }).click();
    await expect(page.locator('#pkgs .pkg').first().locator('h3')).toHaveText('Kashmir');
    // A shared ?tab=i link opens on International packages too
    await page.goto('/?tab=i');
    await expect(page.locator('#pkgs .pkg').first().locator('h3')).toHaveText('Thailand');
  });

  test('every international destination sold is in the homepage list', async ({ page }) => {
    await setup(page);
    await page.goto('/');
    await page.getByRole('tab', { name: 'International' }).click();
    const opts = await page.locator('#qs-to option').allTextContents();
    for (const d of ['Europe', 'Thailand', 'Singapore', 'Bali', 'Dubai & Abu Dhabi', 'Vietnam', 'Turkey']) expect(opts).toContain(d);
    await page.selectOption('#qs-to', 'Dubai & Abu Dhabi');
    await page.getByRole('button', { name: 'Find packages' }).click();
    await expect(page.locator('#pkgs-list .pkg h3')).toHaveText(['Dubai & Abu Dhabi']);
  });

  test('search matches whole words and prefers packages that match every word', async ({ page }) => {
    await setup(page);
    await page.goto('/packages.html?q=Agra');
    await expect(page.locator('#pkgs-list .pkg h3')).toHaveText(['Golden Triangle']);
    await page.goto('/packages.html?q=Goa%20Paris');
    // No trip covers both: Goa and the tours that visit Paris are shown, with a note saying so; nothing else.
    const names = await page.locator('#pkgs-list .pkg h3').allTextContents();
    expect(names).toContain('Goa');
    expect(names).not.toContain('Kerala');
    await expect(page.locator('#snote')).toContainText('No single package includes all of these');
    await page.goto('/packages.html?q=Sikkim%20%26%20Darjeeling');
    await expect(page.locator('#snote')).not.toContainText('No single package');
    await page.goto('/packages.html?q=Munnar');
    expect(await page.locator('#pkgs-list .pkg h3').allTextContents()).toContain('Kerala');
    await page.goto('/packages.html?q=Somewhere');
    await expect(page.locator('#empty')).toBeVisible();
  });

  test('package first screen answers where, how long, what it costs and what is included', async ({ page }) => {
    await setup(page);
    await page.goto('/kashmir-5n6d-tour-package.html');
    await expect(page.locator('.pk-where')).toHaveText('Kashmir · 5 nights / 6 days');
    await expect(page.locator('.facts .f-price')).toContainText('₹16,575');
    await expect(page.locator('.facts .f-price .basis')).toHaveText('per person, twin sharing');
    await expect(page.locator('.pk-glance')).toContainText('Price includes:');
    await page.locator('.pk-glance').getByRole('button', { name: 'Get a quote' }).click();
    await expect(page.locator('#dq-title')).toHaveText('Kashmir Highlights · 5N/6D');
    await page.locator('#dq-close').click();
  });

  test('packages page: catalogue, toolbar region, Clear all, chips and the duration switch', async ({ page }, info) => {
    const sent = await setup(page);
    await page.goto('/packages.html');
    const cards = page.locator('#pkgs-list .pkg');
    expect(await cards.count()).toBeGreaterThan(40);
    await expect(page.locator('#count')).toHaveText(/^\d+ destinations, \d+ packages$/);
    await expect(page.locator('#reset')).toBeHidden();
    await expect(page.locator('#pkgs-list .badge')).toHaveCount(0);
    // A card with several durations: switching updates length, route, price, basis and link together
    const k = page.locator('#pkgs-list .pkg[data-grp="Kerala"]');
    await expect(k.locator('.f-len')).toHaveText('4 nights / 5 days');
    await k.getByRole('button', { name: '6N/7D' }).click();
    await expect(k.locator('.f-len')).toHaveText('6 nights / 7 days');
    await expect(k.locator('.f-route')).toContainText('Kovalam');
    await expect(k.locator('.f-amt b')).toHaveText('₹14,875');
    await expect(k.locator('.f-go')).toHaveAttribute('href', 'kerala-6n7d-tour-package.html');
    // The enquiry stays on the card as a secondary link, for the chosen duration
    await k.getByRole('button', { name: /Enquire/ }).click();
    await expect(page.locator('#dq-title')).toHaveText('Kerala with Kovalam · 6N/7D');
    await page.locator('#dq-close').click();
    expect(sent.length).toBe(0);
    // Trip type filter: a removable chip appears, Clear all shows
    if (isMobile(info)) await page.getByRole('button', { name: 'Filters' }).click();
    await page.locator('label.f-opt', { hasText: 'Family' }).click();
    if (isMobile(info)) { await expect(page.locator('#fshow')).toHaveText(/^Show \d+ destinations?$/); await page.locator('#fshow').click(); }
    await expect(page).toHaveURL(/type=family/);
    await expect(page.locator('.achip')).toHaveText(/Family/);
    if (!isMobile(info)) await expect(page.locator('#reset')).toBeVisible();
    await page.locator('.achip').click();
    await expect(page).not.toHaveURL(/type=/);
    await expect(page.locator('.achip')).toHaveCount(0);
    // Domestic in the toolbar
    await page.locator('.seg label', { hasText: 'Domestic' }).click();
    expect(new Set(await cards.evaluateAll(a => a.map(x => x.dataset.r)))).toEqual(new Set(['in']));
  });

  test('packages page on phones: filter panel opens, closes with Escape and Show results, and fits 320px', async ({ page }, info) => {
    test.skip(!isMobile(info), 'phones only');
    await setup(page);
    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto('/packages.html');
    await expect(page.locator('#filters')).toBeHidden();
    await expect(page.locator('#count')).toBeVisible();
    await expect(page.locator('#sort')).toBeVisible();
    const tog = page.locator('#ftoggle');
    await tog.click();
    await expect(page.getByRole('dialog', { name: 'Filters' })).toBeVisible();
    await expect(tog).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('main .results')).toHaveJSProperty('inert', true);
    await page.keyboard.press('Escape');
    await expect(page.locator('#filters')).toBeHidden();
    await expect(tog).toBeFocused();
    await tog.click();
    await page.getByRole('button', { name: 'Close filters' }).click();
    await expect(page.locator('#filters')).toBeHidden();
    // Long names wrap; nothing scrolls sideways
    await page.goto('/packages.html?r=intl&sort=days');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    const wide = await page.locator('#pkgs-list .pkg').evaluateAll(a => a.filter(x => x.scrollWidth > x.clientWidth + 1).map(x => x.dataset.n));
    expect(wide).toEqual([]);
  });

  test('packages page on desktop: three columns beside the sidebar, prices and actions aligned', async ({ page }, info) => {
    test.skip(isMobile(info), 'desktop only');
    await setup(page);
    await page.setViewportSize({ width: 1366, height: 900 });
    await page.goto('/packages.html');
    const row = await page.locator('#pkgs-list .pkg').evaluateAll(a => a.slice(0, 3).map(x => ({ top: Math.round(x.getBoundingClientRect().top),
      price: Math.round(x.querySelector('.f-price').getBoundingClientRect().top), go: Math.round(x.querySelector('.f-go').getBoundingClientRect().top) })));
    expect(new Set(row.map(r => r.top)).size).toBe(1);
    expect(new Set(row.map(r => r.price)).size).toBe(1);
    expect(new Set(row.map(r => r.go)).size).toBe(1);
    const side = await page.locator('#filters').boundingBox();
    expect(side.width).toBeGreaterThanOrEqual(220);
    expect(side.width).toBeLessThanOrEqual(240);
  });

  test('"Popular this season" cards: photo, length, route, price with basis and one action that follow the duration', async ({ page }) => {
    await setup(page);
    await page.goto('/');
    const card = () => page.locator('#pkgs .pkg[data-grp="Kashmir"]');
    await expect(page.locator('#pkgs .badge')).toHaveCount(0);
    // Opens on the shortest duration with a standard price (5N/6D); 4N/5D is a group price.
    await expect(card().locator('.f-len')).toHaveText('5 nights / 6 days');
    await expect(card().locator('.f-route')).toContainText('Srinagar');
    await expect(card().locator('.f-amt')).toHaveText('From ₹16,575');
    await expect(card().locator('.f-basis')).toHaveText('per person, twin sharing');
    await expect(card().locator('.f-go')).toHaveAttribute('href', 'kashmir-5n6d-tour-package.html');
    await expect(card().locator('.btn')).toHaveCount(1);
    await card().getByRole('button', { name: '4N/5D' }).click();
    await expect(card().getByRole('button', { name: '4N/5D' })).toHaveAttribute('aria-pressed', 'true');
    await expect(card().getByRole('button', { name: '4N/5D' })).toBeFocused();
    await expect(card().locator('.f-len')).toHaveText('4 nights / 5 days');
    await expect(card().locator('.f-amt b')).toHaveText('₹10,050');
    await expect(card().locator('.f-basis')).toHaveText('per person in a group of 16 or more (₹16,000 each for 2)');
    await expect(card().locator('.f-go')).toHaveAttribute('href', 'kashmir-4n5d-tour-package.html');
    // International cards use the same real prices and basis
    await page.getByRole('tab', { name: 'International' }).click();
    const eu = page.locator('#pkgs .pkg[data-n="Europe Highlights"]');
    await expect(eu.locator('.f-amt b')).toHaveText('₹86,499');
    await expect(eu.locator('.f-len')).toHaveText('7 nights / 8 days');
    // Euro prices keep their currency and "land only"
    const tr = page.locator('#pkgs .pkg[data-n="Turkey"]');
    await expect(tr.locator('.f-amt b')).toHaveText(/^€/);
    await expect(tr.locator('.f-basis')).toContainText('land only');
  });

  test('every "Popular this season" card shows a real photo', async ({ page }, info) => {
    test.skip(info.project.name !== 'chromium', 'photo files are browser independent');
    await setup(page);
    for (const tab of ['Domestic', 'International']) {
      await page.goto('/');
      await page.getByRole('tab', { name: tab }).click();
      await page.locator('#pkgs img').evaluateAll(imgs => imgs.forEach(i => { i.loading = 'eager'; }));
      await expect.poll(() => page.locator('#pkgs .pkg').evaluateAll(a => a.filter(x => { const i = x.querySelector('.art img'); return !i || !i.complete || !i.naturalWidth; }).map(x => x.dataset.n)), { message: tab }).toEqual([]);
    }
  });

  test('"Popular this season" cards line up and fit a 320px screen', async ({ page }) => {
    await setup(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/');
    const tops = sel => page.locator('#pkgs .pkg').evaluateAll((a, s) => a.slice(0, 3).map(x => Math.round(x.querySelector(s).getBoundingClientRect().top)), sel);
    for (const sel of ['.f-price', '.f-go']) expect(new Set(await tops(sel)).size, sel).toBe(1);
    await page.setViewportSize({ width: 320, height: 740 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    const box = await page.locator('#pkgs .pkg').first().boundingBox();
    expect(box.width).toBeLessThanOrEqual(300);
  });

  test('every destination in the homepage lists finds at least one package', async ({ page }, info) => {
    test.skip(info.project.name !== 'chromium', 'search logic is browser independent');
    await setup(page);
    for (const [tab, r] of [['Domestic', 'in'], ['International', 'intl']]) {
      await page.goto('/');
      await page.getByRole('tab', { name: tab }).click();
      const opts = (await page.locator('#qs-to option').evaluateAll(o => o.map(x => x.value))).filter(v => v && v !== '__other');
      for (const d of opts) {
        await page.goto('/packages.html?' + new URLSearchParams({ q: d, r }));
        await expect(page.locator('#pkgs-list .pkg').first(), d).toBeVisible();
      }
    }
  });

  test('month and travellers from the homepage are shown with the results', async ({ page }) => {
    await setup(page);
    await page.goto('/packages.html?q=Kerala&r=in&m=2027-02&pax=2%20adults');
    await expect(page.locator('#snote')).toContainText('February 2027, 2 adults');
    await page.goto('/packages.html?q=Kerala');
    await expect(page.locator('#snote .trip-note')).toHaveCount(0);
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
    await page.locator('label.f-opt', { hasText: 'Up to 4 nights' }).click();
    if (isMobile(info)) await page.locator('#fshow').click();
    await page.locator('.seg label', { hasText: 'International' }).click();
    await expect(page).toHaveURL(/r=intl/);
    await expect(page).toHaveURL(/dur=short/);
    const nights = await page.locator('#pkgs-list .pkg').evaluateAll(a => a.map(x => +x.dataset.nights));
    expect(nights.length).toBeGreaterThan(0);
    for (const n of nights) expect(n).toBeLessThanOrEqual(4);
    await page.reload();
    await expect(page.locator('input[name=dur][value=short]')).toBeChecked();
    await expect(page.locator('input[name=r][value=intl]')).toBeChecked();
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

  // D-10: ad click IDs / UTM tags from the landing URL travel with the enquiry and name the campaign in WhatsApp.
  const AD = '?utm_source=google&utm_medium=cpc&utm_campaign=hhc_search_international_hyd&gclid=TEST123';
  // searchParams.get() already decodes the text.
  const waText = async (page, sel) => new URL(await page.locator(sel).first().getAttribute('href')).searchParams.get('text');
  const REF = '(ref: hhc_search_international_hyd)';

  test('ad attribution is kept for the visit, sent with the enquiry and named in WhatsApp', async ({ page }) => {
    const sent = await setup(page);
    await page.goto('/thailand-tour-package.html' + AD);
    expect(await waText(page, 'a.wa-go')).toMatch(/\(ref: hhc_search_international_hyd\)$/);
    // A second ad click in the same visit does not replace the first one.
    await page.goto('/packages.html?utm_campaign=other_campaign&gclid=OTHER');
    await page.goto('/kerala-4n5d-tour-package.html');
    expect(await waText(page, '.mbar a.wa')).toBe('Hello Hyderabad Holidays Co., I found you on hydholidays.com (page: '
      + (await page.locator('h1').first().textContent()).trim() + '). I would like some help planning a trip. ' + REF);
    await page.getByRole('button', { name: 'Enquire about this trip' }).click();
    await page.fill('#dq-name', 'QA TEST D-10, please ignore');
    await page.fill('#dq-phone', '98765 43210');
    await page.getByRole('button', { name: 'Send enquiry' }).click();
    await expect(page.locator('#dq-ok')).toBeVisible();
    expect(sent.length).toBe(1);
    expect(sent[0].attribution).toMatchObject({ gclid: 'TEST123', utm_source: 'google', utm_medium: 'cpc',
      utm_campaign: 'hhc_search_international_hyd', landing_path: '/thailand-tour-package.html' });
    expect(Object.keys(sent[0].attribution).sort()).toEqual(['gclid', 'landing_path', 'ts', 'utm_campaign', 'utm_medium', 'utm_source']);
    // The popup's WhatsApp fallback keeps the lead reference and then names the campaign.
    expect(await waText(page, '#dq-wa')).toMatch(new RegExp('\\nRef: ' + sent[0].lead_id + '\\n' + REF.replace(/[()]/g, '\\$&') + '$'));
    // GA4 events unchanged: the lead fires once and carries no attribution or contact details.
    const ev = await events(page);
    expect(ev.filter(e => e[1] === 'generate_lead').length).toBe(1);
    expect(JSON.stringify(ev)).not.toMatch(/TEST123|QA TEST/);
  });

  test('without ad tags, enquiries and WhatsApp messages are unchanged', async ({ page }) => {
    const sent = await setup(page);
    await page.goto('/kerala-4n5d-tour-package.html');
    expect(await page.evaluate(() => sessionStorage.getItem('hhc_attr'))).toBeNull();
    expect(await waText(page, '.mbar a.wa')).not.toContain('(ref:');
    expect(await waText(page, 'a.wa-go')).not.toContain('(ref:');
    await page.getByRole('button', { name: 'Enquire about this trip' }).click();
    await page.fill('#dq-name', 'QA TEST D-10, please ignore');
    await page.fill('#dq-phone', '98765 43210');
    await page.getByRole('button', { name: 'Send enquiry' }).click();
    await expect(page.locator('#dq-ok')).toBeVisible();
    expect(sent[0]).not.toHaveProperty('attribution');
  });

  test('a crafted ad link cannot break the page or put its own words into WhatsApp', async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const sent = await setup(page);
    // 199 letters + an emoji: cutting at 200 UTF-16 units used to leave half an emoji, and encodeURIComponent threw.
    await page.goto('/thailand-tour-package.html?utm_campaign=' + 'a'.repeat(199) + '%F0%9F%98%80&gclid=EMOJI');
    expect(await waText(page, '.mbar a.wa')).toMatch(/planning a trip\.$/);
    await page.getByRole('button', { name: 'Enquire about this trip' }).click();
    await page.fill('#dq-name', 'QA TEST D-10, please ignore');
    await page.fill('#dq-phone', '98765 43210');
    await page.getByRole('button', { name: 'Send enquiry' }).click();
    await expect(page.locator('#dq-ok')).toBeVisible();
    expect(sent[0].attribution.utm_campaign).toBe('a'.repeat(199) + '\u{1F600}');
    expect(errors).toEqual([]);
    // Text with line breaks or punctuation is still recorded, but never added to a WhatsApp message.
    await page.evaluate(() => sessionStorage.clear());
    await page.goto('/kerala-4n5d-tour-package.html?utm_campaign=' + encodeURIComponent('x)\nPayment received: Rs 50,000\n(ref: y') + '&gclid=CRAFT');
    expect(await waText(page, '.mbar a.wa')).not.toMatch(/ref:|Payment/);
    expect(await waText(page, 'a.wa-go')).not.toMatch(/ref:|Payment/);
    expect(await page.evaluate(() => JSON.parse(sessionStorage.getItem('hhc_attr')).utm_campaign)).toBe('x) Payment received: Rs 50,000 (ref: y');
    expect(errors).toEqual([]);
  });

  test('a damaged saved record is replaced by the tags of the current visit', async ({ page }) => {
    await setup(page);
    for (const bad of ['[]', '{}', '{"utm_campaign":{"x":1}}', 'not json']) {
      await page.goto('/contact.html');
      await page.evaluate(v => sessionStorage.setItem('hhc_attr', v), bad);
      await page.goto('/kerala-4n5d-tour-package.html' + AD);
      const saved = await page.evaluate(() => JSON.parse(sessionStorage.getItem('hhc_attr')));
      expect(saved).toMatchObject({ gclid: 'TEST123', utm_campaign: 'hhc_search_international_hyd', landing_path: '/kerala-4n5d-tour-package.html' });
      expect(await waText(page, '.mbar a.wa')).toMatch(/\(ref: hhc_search_international_hyd\)$/);
      await page.evaluate(() => sessionStorage.clear());
    }
  });

  test('the contact form sends the attribution and its WhatsApp fallback names the campaign', async ({ page }) => {
    const sent = await setup(page);
    await page.goto('/contact.html' + AD);
    await page.fill('#f-name', 'QA TEST D-10, please ignore');
    await page.fill('#f-phone', '98765 43210');
    await page.locator('#enq [type=submit]').click();
    await expect(page.locator('#ok')).toBeVisible();
    expect(sent.length).toBe(1);
    expect(sent[0].attribution).toMatchObject({ gclid: 'TEST123', utm_campaign: 'hhc_search_international_hyd', landing_path: '/contact.html' });
    expect(await waText(page, '#ok-wa')).toMatch(new RegExp('\\nRef: ' + sent[0].lead_id + '\\n\\(ref: hhc_search_international_hyd\\)$'));
  });

  test('a phone number typed with its country code is not sent with the code twice', async ({ page }) => {
    const sent = await setup(page);
    await page.goto('/kerala-4n5d-tour-package.html');
    await page.getByRole('button', { name: 'Enquire about this trip' }).click();
    await page.fill('#dq-name', 'QA TEST, please ignore');
    await page.fill('#dq-phone', '919876543210');
    await page.getByRole('button', { name: 'Send enquiry' }).click();
    await expect(page.locator('#dq-ok')).toBeVisible();
    expect(sent[0].phone).toBe('+91 98765 43210');
    for (const [typed, want] of [['919876543210', '+91 98765 43210'], ['+91 98765 43210', '+91 98765 43210'], ['09876543210', '+91 98765 43210']]) {
      await page.goto('/contact.html');
      await page.fill('#f-name', 'QA TEST, please ignore');
      await page.fill('#f-phone', typed);
      await page.locator('#enq [type=submit]').click();
      await expect(page.locator('#ok')).toBeVisible();
      expect(sent.at(-1).phone, typed).toBe(want);
    }
  });

  test('the popup does not move focus away from a field the visitor has already chosen', async ({ page }) => {
    const sent = await setup(page);
    await page.goto('/goa-4n5d-tour-package.html');
    await page.getByRole('button', { name: 'Enquire about this trip' }).click();
    await expect(page.locator('#dq-name')).toBeFocused();
    await page.locator('#dq-phone').click();
    await page.keyboard.type('9876543210');
    await page.waitForTimeout(200);
    await expect(page.locator('#dq-phone')).toBeFocused();
    await expect(page.locator('#dq-phone')).toHaveValue('9876543210');
    await expect(page.locator('#dq-name')).toHaveValue('');
    expect(sent.length).toBe(0);
  });

  test('a failed send keeps the details and offers WhatsApp', async ({ page }) => {
    await setup(page, { fail: true });
    await page.goto('/packages.html?q=Somewhere');
    await page.locator('#empty-enq').click();
    await page.fill('#dq-name', 'QA Solo');
    await page.fill('#dq-phone', '98765 43210');
    await page.fill('#dq-dest', 'Ladakh');
    await page.getByRole('button', { name: 'Send enquiry' }).click();
    await expect(page.locator('#dq-fail')).toBeVisible();
    await expect(page.locator('#dq-wa')).toHaveAttribute('href', /wa\.me\/917075040406\?text=.*Ladakh/);
    expect(JSON.stringify(await events(page))).not.toContain('generate_lead');
  });
});

test.describe('travel assistant', () => {
  // The assistant API is mocked with a slow reply; nothing reaches the real assistant.
  const slowAgent = async page => {
    const asked = [];
    await page.route(/\/api\/agent/, async route => {
      const body = route.request().postDataJSON();asked.push(body.messages.at(-1).content);
      await new Promise(r => setTimeout(r, 1500));
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, reply: 'Reply to ' + body.messages.at(-1).content }) });
    });
    return asked;
  };

  test('a message typed while a reply is pending is kept, not erased', async ({ page }) => {
    await setup(page);
    const asked = await slowAgent(page);
    await page.goto('/travel-assistant.html');
    await page.fill('#chat-input', 'First question');
    await page.keyboard.press('Enter');
    await page.fill('#chat-input', 'Second question');
    await page.keyboard.press('Enter');
    await expect(page.locator('#chat-input')).toHaveValue('Second question');
    await expect(page.locator('#chat-log')).toContainText('Reply to First question');
    await page.keyboard.press('Enter');
    await expect(page.locator('#chat-log')).toContainText('Reply to Second question');
    expect(asked).toEqual(['First question', 'Second question']);
  });

  test('starting a new chat while a reply is pending drops that reply', async ({ page }) => {
    await setup(page);
    await slowAgent(page);
    await page.goto('/travel-assistant.html');
    await page.fill('#chat-input', 'Old question');
    await page.keyboard.press('Enter');
    await page.locator('#chat-reset').click();
    await page.waitForTimeout(2200);
    await expect(page.locator('#chat-log')).not.toContainText('Old question');
    await expect(page.locator('#chat-log')).not.toContainText('Reply to');
    expect(await page.evaluate(() => sessionStorage.getItem('hh-assistant-chat'))).toBe('[]');
    await page.fill('#chat-input', 'New question');
    await page.keyboard.press('Enter');
    await expect(page.locator('#chat-log')).toContainText('Reply to New question');
  });
});

test.describe('hero carousel, floating buttons and progress bar', () => {
  test('hero is one prioritised photo with no slideshow; the trip-type carousel is the only motion', async ({ page }) => {
    await setup(page);
    await page.goto('/');
    await expect(page.locator('.hero .slide')).toHaveCount(1);
    const img = page.locator('.hero img');
    await expect(img).toHaveAttribute('fetchpriority', 'high');
    await expect(img).not.toHaveAttribute('loading', 'lazy');
    await expect(page.locator('#hero-pause, #hero-next, #hero-dots')).toHaveCount(0);
    await expect(page.locator('.hero .credit')).toContainText('Dal Lake, Kashmir');
    expect(await page.evaluate(() => document.querySelectorAll('[aria-roledescription=carousel]').length)).toBe(1);
  });

  test('back to top sits below WhatsApp (above the bar on phones), appears after scrolling and returns to the top', async ({ page }, info) => {
    await setup(page);
    await page.goto('/kashmir-5n6d-tour-package.html');
    const top = page.getByRole('button', { name: 'Back to top' });
    await expect(top).toBeHidden();
    await page.evaluate(() => window.scrollTo(0, 1500));
    await expect(top).toBeVisible();
    const wa = await page.locator('.mbar .wa').boundingBox(), tb = await top.boundingBox();
    if (isMobile(info)) {
      // phones: a round button just above the bottom bar, at the right
      const bar = await page.locator('.mbar').boundingBox();
      expect(tb.y + tb.height).toBeLessThanOrEqual(bar.y);
      expect(bar.x + bar.width - (tb.x + tb.width)).toBeLessThan(24);
    } else {
      expect(tb.y).toBeGreaterThan(wa.y + wa.height - 1);
      expect(Math.abs((tb.x + tb.width / 2) - (wa.x + wa.width / 2))).toBeLessThan(2);
    }
    expect(tb.width).toBeGreaterThanOrEqual(44);
    await top.click();
    await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 5000 }).toBeLessThan(5);
    await expect(top).toBeHidden();
  });

  test('progress bar runs from 0 to 100% and hides on short pages', async ({ page }) => {
    await setup(page);
    await page.goto('/packages.html');
    const scale = () => page.evaluate(() => +(/scaleX\(([\d.]+)\)/.exec(document.querySelector('.progress span').style.transform) || [0, 0])[1]);
    expect(await scale()).toBe(0);
    await page.evaluate(() => window.scrollTo(0, (document.documentElement.scrollHeight - innerHeight) / 2));
    await expect.poll(scale).toBeGreaterThan(0.4);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect.poll(scale).toBe(1);
    await page.setViewportSize({ width: 1366, height: 4000 });
    await page.goto('/shipping.html');
    await expect(page.locator('.progress')).toBeHidden();
  });
});

test.describe('trip types carousel', () => {
  const TYPES = [['Couples & honeymoons', 'honeymoon'], ['Europe tours', 'europe'], ['Hills & snow', 'hills'], ['Pilgrimage & heritage', 'pilgrimage'], ['Family holidays', 'family']];
  const centre = page => page.locator('#types .type.is-c b');
  const open = async page => {
    await setup(page);
    await page.goto('/');
    await page.locator('#types').scrollIntoViewIfNeeded();
  };
  // Positions of the three cards in view, relative to the carousel window
  const layout = page => page.evaluate(() => {
    const v = document.querySelector('.tc-view').getBoundingClientRect();
    const cards = [...document.querySelectorAll('#types .type')].map(a => ({ t: a.querySelector('b').textContent, r: a.getBoundingClientRect(), c: a.classList.contains('is-c') }))
      .filter(x => x.r.right > v.left + 1 && x.r.left < v.right - 1);
    return { mid: v.left + v.width / 2, left: v.left, right: v.right, cards: cards.map(x => ({ t: x.t, l: x.r.left, rt: x.r.right, mid: x.r.left + x.r.width / 2, c: x.c })) };
  });

  test('keeps the five original links, with decorative copies hidden from keyboard and screen readers', async ({ page }) => {
    await open(page);
    const orig = page.locator('#types .type:not(.tc-copy)');
    await expect(orig).toHaveCount(5);
    for (const [i, type] of ['honeymoon', 'family', 'pilgrimage', 'hills', 'europe'].entries())
      await expect(orig.nth(i)).toHaveAttribute('href', `packages.html?type=${type}`);
    for (const c of await page.locator('#types .tc-copy').all()) {
      await expect(c).toHaveAttribute('aria-hidden', 'true');
      await expect(c).toHaveAttribute('tabindex', '-1');
    }
    await expect(page.getByRole('button', { name: 'Pause trip types' })).toBeVisible();
  });

  test('steps left to right through all five cards and loops without a jump', async ({ page }, info) => {
    await open(page);
    await expect(centre(page)).toHaveText(TYPES[0][0]);
    // Record, every frame, which card sits under the middle of the carousel
    await page.evaluate(() => {
      const v = document.querySelector('.tc-view'); window.__seen = [];
      const tick = () => {
        const r = v.getBoundingClientRect(), el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        const t = el && el.closest('.type') && el.closest('.type').querySelector('b').textContent;
        if (t && window.__seen[window.__seen.length - 1] !== t) window.__seen.push(t);
        window.__raf = requestAnimationFrame(tick);
      };
      tick();
    });
    const next = page.getByRole('button', { name: 'Next trip type' });
    for (let k = 1; k <= 6; k++) {
      const before = await layout(page);
      const leftCard = before.cards.find(x => x.mid < before.mid - 20);
      await next.click();
      const want = TYPES[k % 5][0];
      // the card on the left moves into the centre
      expect(leftCard.t).toBe(want);
      await expect(centre(page)).toHaveText(want);
      await page.waitForTimeout(650);
      const after = await layout(page);
      const c = after.cards.find(x => x.c);
      expect(c.t).toBe(want);
      expect(Math.abs(c.mid - after.mid)).toBeLessThan(2);
      // a card on each side, the centre one shown in full
      expect(after.cards.some(x => x.mid < after.mid - 20)).toBe(true);
      expect(after.cards.some(x => x.mid > after.mid + 20)).toBe(true);
      expect(c.l).toBeGreaterThanOrEqual(after.left - 1);
      expect(c.rt).toBeLessThanOrEqual(after.right + 1);
      // at rest the centre card is always one of the real links
      await expect(page.locator('#types .type.is-c')).not.toHaveClass(/tc-copy/);
    }
    const seen = await page.evaluate(() => { cancelAnimationFrame(window.__raf); return window.__seen; });
    expect(seen).toEqual([0, 1, 2, 3, 4, 5, 6].map(k => TYPES[k % 5][0]));
    if (isMobile(info)) expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
  });

  test('Previous goes back, and pause stops the rotation', async ({ page }) => {
    await open(page);
    await page.getByRole('button', { name: 'Previous trip type' }).click();
    await expect(centre(page)).toHaveText('Family holidays');
    const pause = page.locator('#types-pause');
    await pause.click();
    await expect(pause).toHaveAttribute('aria-pressed', 'true');
    await expect(pause).toHaveText('Play');
    await page.mouse.move(0, 0);
    await page.waitForTimeout(4000);
    await expect(centre(page)).toHaveText('Family holidays');
  });

  test('autoplays every three seconds and holds while hovered or focused', async ({ page }) => {
    await open(page);
    await page.mouse.move(0, 0);
    await expect(centre(page)).toHaveText(TYPES[1][0], { timeout: 6000 });
    await page.locator('.tc-view').hover();
    const held = await centre(page).textContent();
    await page.waitForTimeout(4000);
    await expect(centre(page)).toHaveText(held);
    // tabbing to a card brings it to the centre and keeps it there
    await page.mouse.move(0, 0);
    await page.locator('#types-next').focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#types .type:focus')).toHaveCount(1);
    const focused = await page.locator('#types .type:focus b').textContent();
    await expect(centre(page)).toHaveText(focused);
    await page.waitForTimeout(4000);
    await expect(centre(page)).toHaveText(focused);
  });

  test('does not autoplay with reduced motion, but the buttons still work', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page);
    await expect(page.locator('#types-pause')).toHaveAttribute('aria-pressed', 'true');
    await page.waitForTimeout(4000);
    await expect(centre(page)).toHaveText(TYPES[0][0]);
    await page.getByRole('button', { name: 'Next trip type' }).click();
    await expect(centre(page)).toHaveText(TYPES[1][0]);
  });

  test('every card opens its original destination from the centre', async ({ page }) => {
    for (let k = 0; k < 5; k++) {
      await open(page);
      await page.locator('#types-pause').click();
      for (let j = 0; j < k; j++) { await page.locator('#types-next').click(); await page.waitForTimeout(650); }
      await expect(centre(page)).toHaveText(TYPES[k][0]);
      await page.locator('#types .type.is-c').click();
      await expect(page).toHaveURL(new RegExp(`packages\\.html\\?type=${TYPES[k][1]}$`));
    }
  });

  test('side cards are clickable too', async ({ page }) => {
    await open(page);
    await page.locator('#types-pause').click();
    const l = await layout(page);
    const right = l.cards.find(x => x.mid > l.mid + 20);
    const box = await page.locator('.tc-view').boundingBox();
    await page.mouse.click(Math.min(right.l + 15, box.x + box.width - 5), box.y + box.height / 2);
    await expect(page).toHaveURL(/packages\.html\?type=family$/);
  });

  test('keeps three cards in view without sideways scrolling at 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await open(page);
    const l = await layout(page);
    expect(l.cards).toHaveLength(3);
    const c = l.cards.find(x => x.c);
    expect(c.l).toBeGreaterThanOrEqual(l.left - 1);
    expect(c.rt).toBeLessThanOrEqual(l.right + 1);
    // each side card shows at least a 20px preview
    expect(l.cards[0].rt - l.left).toBeGreaterThan(20);
    expect(l.right - l.cards[2].l).toBeGreaterThan(20);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });
});

test.describe('homepage sections', () => {
  test('the section order runs from discovery to company details', async ({ page }) => {
    await setup(page);
    await page.goto('/');
    await expect(page.locator('main section:not([hidden]) h2:not(.sr-only)')).toHaveText(['Popular this season', 'Trips for every kind of traveller', 'Not sure where to go? Compare four favourites',
      'What your quote covers', 'How planning with HydHolidays works', 'Read before you decide', 'Common questions', 'Meet your Hyderabad travel team']);
  });

  test('the destination list comes from the catalogue, including Dubai, Vietnam and Turkey', async ({ page }) => {
    await setup(page);
    await page.goto('/');
    await page.getByRole('tab', { name: 'International' }).click();
    const opts = await page.locator('#qs-to option').allTextContents();
    for (const d of ['Dubai & Abu Dhabi', 'Vietnam', 'Turkey', 'Thailand', 'Europe']) expect(opts).toContain(d);
  });

  test('tabs work by keyboard, and the Popular switch, finder, cards, link and start table stay in step', async ({ page }) => {
    await setup(page);
    await page.goto('/');
    await expect(page.locator('#hm-starts tr')).toHaveCount(6);
    await expect(page.locator('#hm-starts')).toContainText('Srinagar');
    await page.getByRole('tab', { name: 'Domestic' }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: 'International' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('[data-feat-t=i]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#pkgs-all')).toHaveText('View all international packages');
    await expect(page.locator('#pkgs-all')).toHaveAttribute('href', 'packages.html?r=intl');
    await expect(page.locator('#hm-starts')).toContainText('Bangkok');
    // and back again from the switch beside "Popular this season"
    await page.locator('[data-feat-t=d]').click();
    await expect(page.getByRole('tab', { name: 'Domestic' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#pkgs .pkg h3').first()).toHaveText('Kashmir');
    await expect(page.locator('#pkgs-all')).toHaveText('View all India packages');
  });

  test('changing a card’s duration updates price, basis and itinerary link together', async ({ page }) => {
    await setup(page);
    await page.goto('/');
    const card = page.locator('#pkgs .pkg', { has: page.locator('h3', { hasText: 'Kashmir' }) });
    await card.getByRole('button', { name: '4N/5D' }).click();
    const fresh = page.locator('#pkgs .pkg', { has: page.locator('h3', { hasText: 'Kashmir' }) });
    await expect(fresh.locator('.f-basis')).toContainText('group of 16 or more');
    await expect(fresh.getByRole('link', { name: /View itinerary/ })).toHaveAttribute('href', 'kashmir-4n5d-tour-package.html');
    await fresh.getByRole('button', { name: '6N/7D' }).click();
    const again = page.locator('#pkgs .pkg', { has: page.locator('h3', { hasText: 'Kashmir' }) });
    await expect(again.locator('.f-basis')).toHaveText('per person, twin sharing');
    await expect(again.locator('.f-amt b')).toHaveText('₹16,900');
  });

  test('comparison, guide, FAQ and office links all lead somewhere real', async ({ page }) => {
    await setup(page);
    await page.goto('/');
    const hrefs = await page.locator('.hm-cmp a, .hm-guides a, .ab-qa a, .hm-faq a, .hm-plan a[href$=".html"], .hm-quote a').evaluateAll(as => as.map(a => a.getAttribute('href')));
    expect(hrefs.length).toBeGreaterThan(10);
    for (const h of new Set(hrefs.filter(h => !h.startsWith('#') && !/^contact\.html#/.test(h))))
      expect((await page.request.get('/' + h)).status(), h).toBe(200);
    await page.getByText('Can you plan a custom itinerary?').click();
    await expect(page.getByText('run a trip privately for your family or group')).toBeVisible();
    const office = page.locator('.ab-office');
    await expect(office.getByRole('link', { name: 'Get directions' })).toHaveAttribute('href', /google\.com\/maps\/search\/\?api=1&query=Gayathri/);
    await expect(office.getByRole('link', { name: 'Call us' })).toHaveAttribute('href', 'tel:+917075040406');
    await expect(office.getByRole('link', { name: 'WhatsApp us' })).toHaveAttribute('href', /^https:\/\/wa\.me\/917075040406/);
    await expect(office).toContainText('Monday to Saturday, 10:00 am – 7:30 pm IST');
    await office.getByRole('link', { name: 'Get a quote' }).click();
    await expect(page.locator('#dq-title')).toBeVisible();
  });

  test('Help me choose jumps to the comparison; photos below the first screen load lazily', async ({ page }) => {
    await setup(page);
    await page.goto('/');
    // checked before scrolling: the trip-type carousel switches its photos to eager once it nears the screen
    for (const img of await page.locator('.hm-cmp img, .hm-guides img, .types img').all()) await expect(img).toHaveAttribute('loading', 'lazy');
    for (const img of await page.locator('main img').all()) { await expect(img).toHaveAttribute('width', /\d+/); await expect(img).toHaveAttribute('height', /\d+/); }
    await page.getByRole('link', { name: 'Help me choose' }).click();
    await expect(page).toHaveURL(/#choose$/);
    await expect(page.locator('#choose h2')).toBeInViewport();
  });

  test('the bottom contact bar leaves the last footer links reachable', async ({ page }, info) => {
    await setup(page);
    await page.goto('/');
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    const bar = page.locator('.mbar .call');
    const last = page.locator('footer .legal');
    await expect(last).toBeInViewport();
    if (isMobile(info) && await bar.isVisible()) {
      const b = await page.locator('.mbar').boundingBox(), l = await last.boundingBox();
      expect(l.y + l.height).toBeLessThanOrEqual(b.y + 1);
    }
  });
});

test.describe('about page', () => {
  test('one H1, the published details, and every action points to the right place', async ({ page }) => {
    await setup(page);
    await page.goto('/about.html');
    const main = page.locator('main');
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText('A local team for holidays near and far');
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://www.hydholidays.com/about.html');
    await expect(page.locator('main h2')).toHaveText(['It started in KPHB', 'From the Himalaya to the Alps', 'What you can count on', 'What we can help you plan', 'How we plan your trip', 'Before you book', 'Come meet us in Kukatpally']);
    // destination tiles open real pages
    for (const [name, href] of [['Kashmir', 'kashmir-tour-packages-from-hyderabad.html'], ['Thailand', 'thailand-tour-package.html'], ['Europe', 'europe-tour-packages-from-hyderabad.html']])
      await expect(main.locator('.ab-dests a', { hasText: name }).first()).toHaveAttribute('href', href);
    for (const href of await main.locator('.ab-dests a').evaluateAll(as => as.map(a => a.getAttribute('href'))))
      expect((await page.request.get('/' + href)).status(), href).toBe(200);
    // "good to know" answers open
    await main.getByText('When do I pay?').click();
    await expect(main.getByText('An advance of 30% confirms a holiday package')).toBeVisible();
    await expect(main.getByRole('link', { name: 'Explore tour packages' })).toHaveAttribute('href', 'packages.html');
    await expect(main.getByRole('link', { name: 'Browse India holidays' })).toHaveAttribute('href', 'packages.html?r=in');
    await expect(main.getByRole('link', { name: 'Browse international tours' })).toHaveAttribute('href', 'packages.html?r=intl');
    await expect(main.getByRole('link', { name: 'See hotels & transfers' })).toHaveAttribute('href', 'hotels.html');
    await expect(main.getByRole('link', { name: 'Get directions' })).toHaveAttribute('href', /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=Gayathri%20Residency%2C%20KPHB%206th%20Phase%20Road/);
    await expect(main.getByRole('link', { name: 'Call us' })).toHaveAttribute('href', 'tel:+917075040406');
    await expect(main.getByRole('link', { name: 'Message us on WhatsApp' })).toHaveAttribute('href', /^https:\/\/wa\.me\/917075040406\?text=/);
    await expect(main).toContainText('Flat No. 406, 4th Floor, Gayathri Residency, KPHB 6th Phase Road, near MedPlus, Kukatpally, Hyderabad, Telangana 500085');
    await expect(main).toContainText('Monday to Saturday, 10:00 am – 7:30 pm IST');
    // photos reserve their space; only the first-screen hero photo loads eagerly
    for (const img of await main.locator('img').all()) {
      await expect(img).toHaveAttribute('width', /\d+/);
      await expect(img).toHaveAttribute('height', /\d+/);
      await expect(img).toHaveAttribute('alt', /.*/);
    }
    await expect(main.locator('.ab-collage img:not([loading])')).toHaveCount(3);
    await expect(main.locator('img[loading=lazy]')).toHaveCount(await main.locator('img').count() - 3);
    expect(await page.evaluate(() => [...document.querySelectorAll('main img')].every(i => i.complete ? i.naturalWidth > 0 : true))).toBe(true);
  });

  test('Plan my trip and the group link open the quote popup', async ({ page }) => {
    await setup(page);
    await page.goto('/about.html');
    for (const name of ['Plan my trip', 'Tell us about your group']) {
      await page.locator('main').getByRole('link', { name }).click();
      await expect(page.locator('#dq-title')).toBeVisible();
      await page.locator('#dq-close').click();
      await expect(page.locator('#dq-title')).toBeHidden();
    }
    expect(page.url()).toMatch(/about\.html$/);
  });

  test('on phones the hero actions come before the photo, and the last office link clears the bottom bar', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await setup(page);
    await page.goto('/about.html');
    const ctas = await page.locator('.ab-ctas').boundingBox(), img = await page.locator('.ab-collage').boundingBox();
    expect(ctas.y + ctas.height).toBeLessThan(img.y);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    const wa = page.locator('main').getByRole('link', { name: 'Message us on WhatsApp' });
    await wa.scrollIntoViewIfNeeded();
    const bar = page.locator('.mbar');
    if (await bar.isVisible()) {
      const b = await bar.boundingBox(), w = await wa.boundingBox();
      expect(w.y + w.height).toBeLessThanOrEqual(b.y);
    }
  });
});

test.describe('mobile', () => {
  test('bottom bar offers Call, WhatsApp and a quote; on a package page it shows the price and asks about that package', async ({ page }, info) => {
    test.skip(!isMobile(info), 'phones only');
    await setup(page);
    await page.goto('/');
    const bar = page.locator('.mbar');
    for (const name of [/Call/, /WhatsApp/, /Get a quote/]) await expect(bar.getByRole(/Get a quote/.test(name) ? 'button' : 'link', { name })).toBeVisible();
    const box = await bar.boundingBox(), vp = page.viewportSize();
    expect(box.width).toBeGreaterThan(vp.width - 2);
    expect(box.y + box.height).toBeGreaterThan(vp.height - 2);
    await bar.getByRole('button', { name: 'Get a quote' }).click();
    await expect(page.locator('#dq-title')).toHaveText('Plan my trip');
    await page.locator('#dq-close').click();
    await page.goto('/kashmir-5n6d-tour-package.html');
    await expect(bar.locator('.mprice')).toContainText('₹16,575');
    await bar.getByRole('button', { name: 'Get a quote' }).click();
    await expect(page.locator('#dq-title')).toHaveText('Kashmir Highlights · 5N/6D');
  });

  test('bottom bar never covers the footer or a form control at the end of a page', async ({ page }, info) => {
    test.skip(!isMobile(info), 'phones only');
    await setup(page);
    for (const url of ['/', '/kashmir-5n6d-tour-package.html', '/contact.html']) {
      await page.goto(url);
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(300);
      const covered = await page.evaluate(() => {
        const bar = document.querySelector('.mbar'); if (getComputedStyle(bar).visibility === 'hidden') return [];
        const r = bar.getBoundingClientRect();
        return [...document.querySelectorAll('footer a, form input:not(.hp), form select, form button')].filter(el => { const c = el.getBoundingClientRect(); return c.width && c.right > r.left && c.left < r.right && c.bottom > r.top && c.top < r.bottom; }).map(el => el.textContent.trim() || el.id);
      });
      expect(covered, url).toEqual([]);
    }
  });
});
