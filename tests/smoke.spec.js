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
    for (const [name, url] of [['Packages', /packages\.html/], ['Hotels & Transfers', /hotels\.html/], ['Trip Planner', /travel-assistant\.html/], ['Blog', /blog\.html/], ['About', /about\.html/], ['Contact', /contact\.html/]]) {
      if (isMobile(info)) await page.getByRole('button', { name: 'Menu' }).click();
      await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name, exact: true }).click();
      await expect(page).toHaveURL(url);
      await expect(page.locator('h1')).toHaveCount(1);
    }
  });

  test('header: one line at every width, the right section marked on each kind of page', async ({ page }) => {
    await setup(page);
    const pages = [['/', ''], ['/packages.html', 'Packages'], ['/about.html', 'About'], ['/contact.html', 'Contact'],
      ['/kerala-munnar-varkala-kovalam-6n7d-tour-package.html', 'Packages'], ['/kashmir-tour-packages-from-hyderabad.html', 'Packages'],
      ['/blog/2026-11-28-sikkim-new-tourist-vehicle-entry-fees-2027.html', 'Blog']];
    for (const w of [320, 390, 768, 1024, 1180, 1181, 1440]) {
      await page.setViewportSize({ width: w, height: 800 });
      for (const [u, cur] of pages) {
        await page.goto(u);
        const f = await page.evaluate(() => { const h = document.querySelector('header'), r = h.getBoundingClientRect(), mid = (r.top + r.bottom) / 2;
          const kids = [...h.querySelectorAll('.wrap > *')].filter(e => e.offsetParent && getComputedStyle(e).position !== 'absolute');
          return { h: r.height, off: kids.filter(k => { const b = k.getBoundingClientRect(); return Math.abs((b.top + b.bottom) / 2 - mid) > 6; }).length, overflow: document.documentElement.scrollWidth - innerWidth,
            current: [...h.querySelectorAll('nav a[aria-current="page"]')].map(a => a.textContent.trim()),
            offscreen: [...h.querySelectorAll('.wrap > *')].filter(e => e.offsetParent && getComputedStyle(e).position !== 'absolute').filter(e => { const b = e.getBoundingClientRect(); return b.left < 0 || b.right > innerWidth + 1; }).map(e => e.className) }; });
        expect(f.offscreen, ` at ${w}px: every header control on screen`).toEqual([]);
        expect(f.off, `${u} at ${w}px: all on one line`).toBe(0);
        expect(f.overflow, `${u} at ${w}px`).toBeLessThanOrEqual(0);
        expect(f.h, `${u} at ${w}px`).toBeLessThanOrEqual(72);
        expect(f.current, `${u} at ${w}px`).toEqual(cur ? [cur] : []);
      }
    }
    await expect(page.locator('header .brand-name')).toHaveText('Hyderabad Holidays Co.');
  });

  test('header menu (below 1101px): keyboard, Escape returns to Menu, Plan my trip opens the enquiry', async ({ page }) => {
    await setup(page);
    for (const w of [390, 768]) {
      await page.setViewportSize({ width: w, height: 800 });
      await page.goto('/about.html');
      const menu = page.locator('#menu'), nav = page.locator('#nav');
      await expect(nav).toBeHidden();
      await menu.focus(); await page.keyboard.press('Enter');
      await expect(nav).toBeVisible();
      await expect(menu).toHaveAttribute('aria-expanded', 'true');
      await expect(menu).toHaveText('Close');
      for (const name of ['Packages', 'Hotels & Transfers', 'Trip Planner', 'Blog', 'About', 'Contact']) {
        await page.keyboard.press('Tab');
        await expect(page.locator(':focus')).toHaveText(name);
      }
      await expect(nav.locator('a[aria-current="page"]')).toHaveText('About');
      await page.keyboard.press('Escape');
      await expect(nav).toBeHidden();
      await expect(menu).toBeFocused();
      await expect(menu).toHaveAttribute('aria-expanded', 'false');
      // phones: Plan my trip is the last row of the menu (the bottom bar has Get a quote); tablets: in the bar
      await menu.click();
      await (w < 701 ? nav.getByRole('link', { name: 'Plan my trip' }) : page.locator('header .cta')).click();
      await expect(page.locator('dialog.enq-dlg')).toBeVisible();
      await expect(nav).toBeHidden();
      await page.keyboard.press('Escape');
    }
  });

  test('homepage names the site "Hyderabad Holidays Co." for search results (one WebSite entity)', async ({ page }) => {
    await setup(page);
    await page.goto('/');
    const ld = await page.evaluate(() => [...document.querySelectorAll('script[type="application/ld+json"]')].map(s => JSON.parse(s.textContent)));
    const sites = ld.filter(o => o['@type'] === 'WebSite');
    expect(sites).toHaveLength(1);
    expect(sites[0]).toMatchObject({ '@id': 'https://www.hydholidays.com/#website', name: 'Hyderabad Holidays Co.', alternateName: 'HydHolidays', url: 'https://www.hydholidays.com/', publisher: { '@id': 'https://www.hydholidays.com/#agency' } });
    expect(ld.find(o => o['@id'] === 'https://www.hydholidays.com/#agency')).toMatchObject({ '@type': 'TravelAgency', name: 'Hyderabad Holidays Co.' });
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', sites[0].url);
    await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute('content', 'Hyderabad Holidays Co.');
    await expect(page.locator('footer .brand-name')).toContainText('Hyderabad Holidays Co.');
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
      await expect(page.locator('header .brand-name')).toHaveText('Hyderabad Holidays Co.');
    }
    await expect(page.locator('header .brand')).toHaveAccessibleName(/Hyderabad Holidays Co\./);
    await expect(page.locator('.starts-note')).toContainText('Travel from Hyderabad to the start');
    await expect(page.locator('header .brand img.seal')).toHaveAttribute('src', /seal-96\.webp/);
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
    await page.locator('#pkgs-list .pkg').first().getByRole('button', { name: /Send an enquiry/ }).click();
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

  test('packages page: catalogue, category strip, budget chip, Clear all and the duration switch', async ({ page }, info) => {
    const sent = await setup(page);
    await page.goto('/packages.html');
    const cards = page.locator('#pkgs-list .pkg');
    expect(await cards.count()).toBeGreaterThan(40);
    await expect(page.locator('#count')).toHaveText(/^\d+ destinations, \d+ packages$/);
    await expect(page.locator('#reset')).toBeHidden();
    await expect(page.locator('#pkgs-list .badge')).toHaveCount(0);
    // A card with several durations: switching updates length, route, price, basis and link together
    const k = page.locator('#pkgs-list .pkg[data-grp="Kerala"]');
    await expect(k.locator('.pk-meta b')).toHaveText('4 nights / 5 days');
    await k.getByRole('button', { name: '6N/7D' }).click();
    await expect(k.locator('.pk-meta b')).toHaveText('6 nights / 7 days');
    await expect(k.locator('.pk-route')).toContainText('Kovalam');
    await expect(k.locator('.pk-amt b')).toHaveText('₹14,875');
    await expect(k.locator('.f-go')).toHaveAttribute('href', 'kerala-6n7d-tour-package.html');
    // The card's WhatsApp link names that package and duration; the enquiry is a secondary button for the chosen duration
    expect(decodeURIComponent(await k.locator('.pk-wa').getAttribute('href'))).toContain('Kerala with Kovalam package (6N/7D)');
    await k.getByRole('button', { name: /Send an enquiry/ }).click();
    await expect(page.locator('#dq-title')).toHaveText('Kerala with Kovalam · 6N/7D');
    await page.locator('#dq-close').click();
    expect(sent.length).toBe(0);
    // Category strip: one choice, pressed, in the URL; Clear all shows; "All packages" clears it
    const cat = name => page.locator('#pk-cats button', { hasText: name });
    await cat('Family').click();
    await expect(page).toHaveURL(/type=family/);
    await expect(cat('Family')).toHaveAttribute('aria-pressed', 'true');
    if (!isMobile(info)) await expect(page.locator('#reset')).toBeVisible();
    await cat('All packages').click();
    await expect(page).not.toHaveURL(/type=/);
    // Budget filter: a removable chip appears
    if (isMobile(info)) await page.getByRole('button', { name: 'Filters' }).click();
    await page.locator('label.f-opt', { hasText: 'Under ₹12,000' }).click();
    if (isMobile(info)) { await expect(page.locator('#fshow')).toHaveText(/^Show \d+ destinations?$/); await page.locator('#fshow').click(); }
    await expect(page).toHaveURL(/bud=u12/);
    await expect(page.locator('.achip')).toHaveText(/Under ₹12,000/);
    for (const p of await cards.evaluateAll(a => a.map(x => x.querySelector('.pk-amt b').textContent))) expect(+p.replace(/[^\d]/g, '')).toBeLessThan(12000);
    await page.locator('.achip').click();
    await expect(page).not.toHaveURL(/bud=/);
    await expect(page.locator('.achip')).toHaveCount(0);
    // India from the category strip
    await cat('India').click();
    expect(new Set(await cards.evaluateAll(a => a.map(x => x.dataset.r)))).toEqual(new Set(['in']));
  });

  test('packages page: search suggestions, 12 cards then "Show more", euro tours after rupee prices, inclusions only from the package', async ({ page }) => {
    await setup(page);
    await page.goto('/packages.html');
    // 12 destinations first; "Show 12 more" reveals the next ones and moves focus to the first new card
    await expect(page.locator('#pkgs-list .pkg:visible')).toHaveCount(12);
    await page.locator('#pk-more-b').click();
    await expect(page.locator('#pkgs-list .pkg:visible')).toHaveCount(24);
    await expect(page.locator('#pkgs-list .pkg').nth(12).locator('h3 a')).toBeFocused();
    // search suggestions come from real destinations and places; choosing one searches
    await page.locator('#pk-q').fill('mun');
    await expect(page.locator('#pk-q-list li').first()).toContainText('Munnar');
    await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/q=Munnar/);
    await expect(page.locator('h1')).toHaveText('Munnar tour packages from Hyderabad');
    // price sort keeps currencies apart: every rupee price, then the euro ones, with a note saying so
    await page.goto('/packages.html?r=intl&sort=price');
    await expect(page.locator('#snote')).toContainText('euros are listed after the rupee prices');
    while (await page.locator('#pk-more-b').isVisible()) await page.locator('#pk-more-b').click();
    const cur = await page.locator('#pkgs-list .pkg .pk-amt b').allTextContents();
    expect(cur.findIndex(t => t.startsWith('€'))).toBe(cur.filter(t => t.startsWith('₹')).length);
    // inclusions are taken from the package's own list; a house-boat night with all meals doesn't make Kerala "All meals"
    await page.goto('/packages.html');
    const tags = await page.locator('#pkgs-list .pkg[data-grp="Kerala"] .pk-incl li').allTextContents();
    expect(tags).toContain('Breakfast');
    expect(tags).not.toContain('All meals');
    // destinations without a photo file show a panel naming the place, not an empty frame
    await expect(page.locator('#pkgs-list .pkg[data-n="Vietnam"] .pk-np')).toContainText('Vietnam');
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
      price: Math.round(x.querySelector('.pk-pr').getBoundingClientRect().top), go: Math.round(x.querySelector('.f-go').getBoundingClientRect().top) })));
    expect(new Set(row.map(r => r.top)).size).toBe(1);
    expect(new Set(row.map(r => r.price)).size).toBe(1);
    expect(new Set(row.map(r => r.go)).size).toBe(1);
    const side = await page.locator('#filters').boundingBox();
    expect(side.width).toBeGreaterThanOrEqual(220);
    expect(side.width).toBeLessThanOrEqual(240);
  });

  test('packages page: every card and every duration choice links to the package it shows, at that package\'s price', async ({ page }) => {
    test.setTimeout(60000); // clicks every duration of all 49 destinations: about 20s in WebKit on its own
    await setup(page);
    await page.goto('/packages.html');
    // the A–Z list on the page names every package with its link and starting price
    const az = await page.locator('.pkg-index li').evaluateAll(l => l.map(li => ({ href: li.querySelector('a').getAttribute('href'), text: li.querySelector('a').textContent, from: li.querySelector('small').textContent })));
    const byHref = Object.fromEntries(az.map(x => [x.href, x]));
    const check = async card => {
      const n = await card.getAttribute('data-n'), href = await card.locator('.f-go').getAttribute('href'), amt = await card.locator('.pk-amt b').textContent();
      expect(byHref[href], `${n} → ${href}`).toBeTruthy();
      expect(byHref[href].text, href).toMatch(new RegExp('^' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' · '));
      expect(byHref[href].from, href).toBe('from ' + amt);
      expect(await card.locator('h3 a').getAttribute('href'), n).toBe(href);
    };
    const cards = page.locator('#pkgs-list .pkg');
    while (await page.locator('#pk-more-b').isVisible()) await page.locator('#pk-more-b').click(); // every card on screen
    for (let i = 0; i < await cards.count(); i++) {
      const grp = await cards.nth(i).getAttribute('data-grp');
      if (!grp) { await check(cards.nth(i)); continue; }
      const card = page.locator(`#pkgs-list .pkg[data-grp="${grp}"]`);
      for (const d of await card.locator('.dur button').allTextContents()) {
        await card.getByRole('button', { name: d, exact: true }).click();
        await expect(card.getByRole('button', { name: d, exact: true })).toHaveAttribute('aria-pressed', 'true');
        await expect(card.getByRole('button', { name: d, exact: true })).toBeFocused();
        await check(card);
      }
    }
  });

  test('packages page: the heading and tab title name the search or region without repeating words', async ({ page }) => {
    await setup(page);
    const base = 'Holiday Packages from Hyderabad: India & Abroad | Hydholidays';
    for (const [query, h1, title] of [
      ['?q=Kashmir', 'Kashmir tour packages from Hyderabad', 'Kashmir tour packages from Hyderabad | Hydholidays'],
      ['?q=Kashmir+tour+packages', 'Kashmir tour packages from Hyderabad', 'Kashmir tour packages from Hyderabad | Hydholidays'],
      ['?q=kashmir+packages+from+hyderabad', 'Kashmir tour packages from Hyderabad', 'Kashmir tour packages from Hyderabad | Hydholidays'],
      ['?q=Kerala+holiday', 'Kerala tour packages from Hyderabad', 'Kerala tour packages from Hyderabad | Hydholidays'],
      ['?r=intl', 'International holiday packages from Hyderabad', 'International holiday packages from Hyderabad | Hydholidays'],
      ['?r=in', 'India holiday packages from Hyderabad', 'India holiday packages from Hyderabad | Hydholidays'],
      ['', 'Holiday packages from Hyderabad', base]]) {
      await page.goto('/packages.html' + query);
      await expect(page.locator('h1'), query).toHaveText(h1);
      await expect(page, query).toHaveTitle(title);
    }
    // switching region updates both; back to All restores the page's own title
    await page.locator('#pk-cats button', { hasText: 'International' }).click();
    await expect(page).toHaveTitle('International holiday packages from Hyderabad | Hydholidays');
    await page.locator('#pk-cats button', { hasText: 'All packages' }).click();
    await expect(page).toHaveTitle(base);
  });

  test('packages page: Clear all, the search chip and the empty state reset the list', async ({ page }, info) => {
    await setup(page);
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto('/packages.html?q=kerala&type=family');
    await expect(page.locator('h1')).toHaveText('Kerala tour packages from Hyderabad');
    await expect(page.locator('.achip-q')).toHaveText(/Search: kerala/);
    await page.locator('.achip-q').click();
    await expect(page).toHaveURL(/packages\.html\?type=family$/);
    await expect(page.locator('.achip-q')).toHaveCount(0);
    // the sidebar's Clear all (its id="reset" used to hide the form's reset(), so it threw)
    if (isMobile(info)) await page.getByRole('button', { name: 'Filters' }).click();
    await page.locator('#reset').click();
    if (isMobile(info)) await page.locator('#fshow').click();
    await expect(page).toHaveURL(/packages\.html$/);
    await expect(page.locator('#count')).toHaveText(/^\d+ destinations, \d+ packages$/);
    // empty results offer to clear the filters or ask for a custom trip
    await page.goto('/packages.html?r=intl&dur=short&type=pilgrimage');
    await expect(page.locator('#empty')).toBeVisible();
    await expect(page.locator('#empty-enq')).toBeVisible();
    await page.locator('#empty-clear').click();
    await expect(page.locator('#empty')).toBeHidden();
    await expect(page).toHaveURL(/packages\.html$/);
    await expect(page.locator('#count')).toBeFocused();
    expect(errors).toEqual([]);
  });

  test('packages page on desktop: the first row\'s prices and actions are on the first screen, clear of the floating buttons', async ({ page }, info) => {
    test.skip(isMobile(info), 'desktop only');
    await setup(page);
    for (const [w, h] of [[1440, 900], [1366, 768], [1024, 768]]) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/packages.html');
      const go = await page.locator('#pkgs-list .pkg').first().locator('.f-go').boundingBox();
      if (h >= 900) expect(go.y + go.height, `${w}x${h}`).toBeLessThanOrEqual(h);
      const hit = await page.evaluate(() => { const b = [...document.querySelectorAll('.mbar a,.mbar button')].filter(e => e.offsetParent).map(e => e.getBoundingClientRect());
        return [...document.querySelectorAll('#pkgs-list .pkg')].some(c => { const r = c.getBoundingClientRect(); return b.some(x => x.left < r.right && x.right > r.left && x.top < r.bottom && x.bottom > r.top); }); });
      expect(hit, `${w}x${h}`).toBe(false);
    }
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
      // the photos load as they come near the screen: scroll past every card, as a visitor would
      for (const c of await page.locator('#pkgs .pkg').all()) await c.scrollIntoViewIfNeeded();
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
    await page.locator('#pk-cats button', { hasText: 'International' }).click();
    await expect(page).toHaveURL(/r=intl/);
    await expect(page).toHaveURL(/dur=short/);
    const nights = await page.locator('#pkgs-list .pkg').evaluateAll(a => a.map(x => +x.dataset.nights));
    expect(nights.length).toBeGreaterThan(0);
    for (const n of nights) expect(n).toBeLessThanOrEqual(4);
    await page.reload();
    await expect(page.locator('input[name=dur][value=short]')).toBeChecked();
    await expect(page.locator('#pk-cats button', { hasText: 'International' })).toHaveAttribute('aria-pressed', 'true');
    // the longest band is its own choice (10 nights or more)
    await page.goto('/packages.html?dur=xl');
    for (const n of await page.locator('#pkgs-list .pkg').evaluateAll(a => a.map(x => +x.dataset.nights))) expect(n).toBeGreaterThanOrEqual(10);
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
  test('carousel has working controls and a pause button, and the text stays put', async ({ page }) => {
    await setup(page);
    await page.goto('/');
    const slides = page.locator('#slides .slide');
    await expect(slides).toHaveCount(3);
    await expect(slides.nth(0)).toHaveClass(/on/);
    // the first photo is the page's priority image; the other two wait until the page has loaded
    await expect(slides.nth(0).locator('img')).toHaveAttribute('fetchpriority', 'high');
    await expect(slides.nth(1).locator('img')).not.toHaveAttribute('fetchpriority', 'high');
    const h1 = await page.locator('h1').boundingBox();
    await page.getByRole('button', { name: 'Next photo' }).click();
    await expect(slides.nth(1)).toHaveClass(/on/);
    await expect(page.locator('#hero-dots button').nth(1)).toHaveAttribute('aria-current', 'true');
    await expect(page.locator('#hero-credit')).toContainText('Kerala backwaters');
    await page.getByRole('button', { name: /Show photo 3/ }).click();
    await expect(slides.nth(2)).toHaveClass(/on/);
    await expect(page.locator('#hero-credit')).toContainText('Phi Phi, Thailand');
    await page.getByRole('button', { name: 'Previous photo' }).click();
    await expect(slides.nth(1)).toHaveClass(/on/);
    expect(await page.locator('h1').boundingBox()).toEqual(h1);
    await expect(page.locator('h1')).toHaveText('Your next holiday starts here');
    const pause = page.locator('#hero-pause');
    await pause.click();
    await expect(pause).toHaveAttribute('aria-pressed', 'true');
    await expect(pause).toHaveText('Play');
  });

  test('carousel does not auto-play when reduced motion is preferred', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await setup(page);
    await page.goto('/');
    await expect(page.locator('#hero-pause')).toHaveAttribute('aria-pressed', 'true');
  });

  test('carousel controls stay clear of the hero text and the trip finder at every width', async ({ page }) => {
    await setup(page);
    for (const w of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width: w, height: 800 });
      await page.goto('/');
      const r = await page.evaluate(() => { const box = s => document.querySelector(s).getBoundingClientRect();
        const ui = box('.hero-ui'), hit = b => ui.left < b.right && ui.right > b.left && ui.top < b.bottom && ui.bottom > b.top;
        return { lead: hit(box('.hero .lead')), h1: hit(box('.hero h1')), finder: hit(box('#qs')), onScreen: ui.left >= 0 && ui.right <= innerWidth };
      });
      expect(r, `${w}px`).toEqual({ lead: false, h1: false, finder: false, onScreen: true });
    }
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
  // Domestic view (the default): four trip types, in the order they reach the centre (left card → centre)
  const TYPES = [['Couples & honeymoons', 'honeymoon'], ['Hills & snow', 'hills'], ['Pilgrimage & heritage', 'pilgrimage'], ['Family holidays', 'family']];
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

  test('keeps the four Domestic links, with decorative copies hidden from keyboard and screen readers', async ({ page }) => {
    await open(page);
    const orig = page.locator('#types .type:not(.tc-copy)');
    await expect(orig).toHaveCount(4);
    for (const [i, type] of ['honeymoon', 'family', 'pilgrimage', 'hills'].entries())
      await expect(orig.nth(i)).toHaveAttribute('href', `packages.html?r=in&type=${type}`);
    for (const c of await page.locator('#types .tc-copy').all()) {
      await expect(c).toHaveAttribute('aria-hidden', 'true');
      await expect(c).toHaveAttribute('tabindex', '-1');
    }
    await expect(page.getByRole('button', { name: 'Pause trip types' })).toBeVisible();
  });

  test('steps left to right through all four cards and loops without a jump', async ({ page }, info) => {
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
      const want = TYPES[k % 4][0];
      // the card on the left moves into the centre
      expect(leftCard.t).toBe(want);
      await expect(centre(page)).toHaveText(want);
      await page.waitForTimeout(650);
      // slow runners may still be finishing the slide: wait for it to come to rest in the middle
      await expect.poll(async () => { const a = await layout(page); const m = a.cards.find(x => x.c); return Math.abs(m.mid - a.mid); }, { timeout: 3000 }).toBeLessThan(2);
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
    expect(seen).toEqual([0, 1, 2, 3, 4, 5, 6].map(k => TYPES[k % 4][0]));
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

  test('a new card every ~2.8s; rapid clicks never double the timer; an explicit pause survives hover and the arrows', async ({ page }) => {
    await open(page);
    // three quick Next clicks, then hands off: the following steps must keep the normal rhythm (no overlapping timers)
    for (let k = 0; k < 3; k++) { await page.getByRole('button', { name: 'Next trip type' }).click(); await page.waitForTimeout(120); }
    await page.mouse.move(0, 0); await page.locator('#types-next').blur();
    // count changes of the visible centre card only (at the end of a loop the carousel silently swaps a copy for
    // its original, which shows the same card and is not a step)
    const gaps = await page.evaluate(() => new Promise(done => { const t = [], name = () => document.querySelector('#types .is-c b')?.textContent; let last = name();
      const obs = new MutationObserver(() => { const c = name(); if (c !== last) { last = c; t.push(performance.now()); } if (t.length === 4) { obs.disconnect(); done(t.slice(1).map((v, i) => Math.round(v - t[i]))); } });
      obs.observe(document.getElementById('types'), { subtree: true, attributes: true, attributeFilter: ['class'] }); }));
    for (const g of gaps) { expect(g, `gaps ${gaps}`).toBeGreaterThanOrEqual(2500); expect(g, `gaps ${gaps}`).toBeLessThanOrEqual(3200); }
    // Pause, then hover and use the arrows: it stays paused
    const pause = page.locator('#types-pause');
    await pause.click();
    await page.locator('.tc-view').hover();
    await page.getByRole('button', { name: 'Next trip type' }).click();
    await page.getByRole('button', { name: 'Previous trip type' }).click();
    await page.mouse.move(0, 0); await page.locator('body').click({ position: { x: 1, y: 1 } });
    const held = await centre(page).textContent();
    await page.waitForTimeout(3500);
    await expect(centre(page)).toHaveText(held);
    await expect(pause).toHaveText('Play');
  });

  test('hero: a new photo every ~4.2s, and an explicit pause survives hovering and the arrows', async ({ page }) => {
    await setup(page);
    await page.goto('/');
    const gaps = await page.evaluate(() => new Promise(done => { const t = []; let last = document.querySelector('#slides .on');
      const obs = new MutationObserver(() => { const c = document.querySelector('#slides .on'); if (c !== last) { last = c; t.push(performance.now()); } if (t.length === 3) { obs.disconnect(); done(t.slice(1).map((v, i) => Math.round(v - t[i]))); } });
      obs.observe(document.getElementById('slides'), { subtree: true, attributes: true, attributeFilter: ['class'] }); }));
    for (const g of gaps) { expect(g, `gaps ${gaps}`).toBeGreaterThanOrEqual(3900); expect(g, `gaps ${gaps}`).toBeLessThanOrEqual(4600); }
    await page.locator('#hero-pause').click();
    await page.locator('.hero-ui').hover();
    await page.getByRole('button', { name: 'Next photo' }).click();
    await page.mouse.move(0, 0); await page.locator('h1').click();
    const on = await page.evaluate(() => [...document.querySelectorAll('#slides .slide')].findIndex(s => s.classList.contains('on')));
    await page.waitForTimeout(5000);
    expect(await page.evaluate(() => [...document.querySelectorAll('#slides .slide')].findIndex(s => s.classList.contains('on')))).toBe(on);
    await expect(page.locator('#hero-pause')).toHaveText('Play');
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
    for (let k = 0; k < 4; k++) {
      await open(page);
      await page.locator('#types-pause').click();
      for (let j = 0; j < k; j++) { await page.locator('#types-next').click(); await page.waitForTimeout(650); }
      await expect(centre(page)).toHaveText(TYPES[k][0]);
      await page.locator('#types .type.is-c').click();
      await expect(page).toHaveURL(new RegExp(`packages\\.html\\?r=in&type=${TYPES[k][1]}$`));
    }
  });

  test('side cards are clickable too', async ({ page }) => {
    await open(page);
    await page.locator('#types-pause').click();
    const l = await layout(page);
    const right = l.cards.find(x => x.mid > l.mid + 20);
    const box = await page.locator('.tc-view').boundingBox();
    await page.mouse.click(Math.min(right.l + 15, box.x + box.width - 5), box.y + box.height / 2);
    await expect(page).toHaveURL(/packages\.html\?r=in&type=family$/);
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
    await expect(page.locator('main section:not([hidden]) h2:not(.sr-only)')).toHaveText(['Popular this season', 'Trips for every kind of traveller', 'Find the right destination',
      'What your quote covers', 'How we plan your trip', 'Read before you decide', 'Common questions', 'Meet your Hyderabad travel team']);
  });

  test('the destination list comes from the catalogue, including Dubai, Vietnam and Turkey', async ({ page }) => {
    await setup(page);
    await page.goto('/');
    await page.getByRole('tab', { name: 'International' }).click();
    const opts = await page.locator('#qs-to option').allTextContents();
    for (const d of ['Dubai & Abu Dhabi', 'Vietnam', 'Turkey', 'Thailand', 'Europe']) expect(opts).toContain(d);
  });

  test('the finder tabs are the one region control: keyboard, Popular, link and start table stay in step', async ({ page }) => {
    await setup(page);
    await page.goto('/');
    await expect(page.locator('[data-feat-t], .hm-seg')).toHaveCount(0); // the second selector beside Popular is gone
    await expect(page.locator('#hm-starts tr')).toHaveCount(6);
    await expect(page.locator('#hm-starts')).toContainText('Srinagar');
    await page.getByRole('tab', { name: 'Domestic' }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: 'International' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tab', { name: 'International' })).toBeFocused();
    await expect(page.locator('#pkgs-all')).toHaveText('View all international packages');
    await expect(page.locator('#pkgs-all')).toHaveAttribute('href', 'packages.html?r=intl');
    await expect(page.locator('#hm-starts')).toContainText('Bangkok');
    await page.keyboard.press('ArrowLeft');
    await expect(page.getByRole('tab', { name: 'Domestic' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#pkgs .pkg h3').first()).toHaveText('Kashmir');
    await expect(page.locator('#pkgs-all')).toHaveText('View all India packages');
  });

  test('switching region updates every region section together, keeps month and travellers, and survives a reload', async ({ page, request }) => {
    await setup(page);
    await page.goto('/');
    const visible = s => page.locator(s).evaluateAll(els => els.filter(e => !e.hidden && e.offsetParent !== null).map(e => (e.querySelector('h3') || e).textContent.trim()));
    const types = () => page.locator('#types .type:not(.tc-copy)').evaluateAll(as => as.map(a => a.getAttribute('href')));
    const D = { choose: ['Kashmir', 'Kerala', 'Goa', 'Andaman'], guides: ['Kerala tour packages from Hyderabad', 'Holidays that start under ₹15,000 per person', 'Gulmarg and Sonamarg get their first snow of the season'] };
    const I = { choose: ['Thailand', 'Bali', 'Singapore'], guides: ['Holidays abroad from Hyderabad: where to go and when', 'Europe tour packages from Hyderabad'] };
    const check = async (R, tab) => {
      const r = tab === 'i' ? 'intl' : 'in';
      expect(await visible('.hm-cmp > li')).toEqual(R.choose);
      expect(await visible('.hm-guides > li')).toEqual(R.guides);
      expect((await types()).every(h => h.startsWith(`packages.html?r=${r}&type=`))).toBe(true);
      await expect(page.locator('#choose-all')).toHaveAttribute('href', `packages.html?r=${r}`);
      await expect(page.locator('#choose-all')).toHaveText(tab === 'i' ? 'View all international trips' : 'View all India trips');
      await expect(page.locator('#pkgs-all')).toHaveAttribute('href', `packages.html?r=${r}`);
      for (const a of await page.locator('#quick a').evaluateAll(as => as.map(x => x.getAttribute('href')))) expect(a).toContain(`r=${r}`);
      await expect(page.locator('#slides .slide.on')).toHaveAttribute('aria-label', tab === 'i' ? /Thailand/ : /Kashmir/);
      expect(await page.evaluate(() => [...document.querySelectorAll('#pkgs .pkg')].map(c => c.dataset.r))).toEqual(Array(6).fill(r));
    };
    await check(D, 'd');
    expect(await types()).toHaveLength(4);
    // month, travellers and a domestic destination chosen; switching keeps the first two and clears the third
    await page.locator('#qs-month').fill('2027-05');
    await page.locator('#qs-pax').selectOption({ index: 3 });
    const pax = await page.locator('#qs-pax').inputValue();
    await page.locator('#qs-to').selectOption('Kashmir');
    const y = await page.evaluate(() => scrollY);
    await page.getByRole('tab', { name: 'International' }).click();
    await check(I, 'i');
    expect(await types()).toHaveLength(3);
    await expect(page).toHaveURL(/\?tab=i$/);
    expect(await page.evaluate(() => scrollY)).toBe(y);
    await expect(page.locator('#qs-month')).toHaveValue('2027-05');
    await expect(page.locator('#qs-pax')).toHaveValue(pax);
    await expect(page.locator('#qs-to')).toHaveValue('');
    // the International trip types still loop left to right with the centre card highlighted
    await page.locator('#types').scrollIntoViewIfNeeded();
    await page.locator('#types-pause').click();
    const centre = page.locator('#types .type.is-c b');
    const seen = [await centre.textContent()];
    for (let k = 0; k < 3; k++) { await page.getByRole('button', { name: 'Next trip type' }).click(); await page.waitForTimeout(600); seen.push(await centre.textContent()); }
    expect(seen[3]).toBe(seen[0]);
    expect(new Set(seen.slice(0, 3)).size).toBe(3);
    // a reload keeps International; back to Domestic restores everything
    await page.reload();
    await expect(page.getByRole('tab', { name: 'International' })).toHaveAttribute('aria-selected', 'true');
    await check(I, 'i');
    await page.getByRole('tab', { name: 'Domestic' }).click();
    await check(D, 'd');
    await expect(page).toHaveURL(/\/$/);
    // every region-filtered catalogue link opens a non-empty list of that region
    for (const q of ['?r=in&type=honeymoon', '?r=in&type=hills', '?r=intl&type=honeymoon', '?r=intl&type=family', '?r=intl&type=europe']) {
      await page.goto('/packages.html' + q);
      const regions = await page.locator('#pkgs-list .pkg').evaluateAll(c => [...new Set(c.map(x => x.dataset.r))]);
      expect(regions, q).toEqual([q.includes('intl') ? 'intl' : 'in']);
    }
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
    await expect(office.getByRole('link', { name: 'Call', exact: true })).toHaveAttribute('href', 'tel:+917075040406');
    await expect(office.getByRole('link', { name: /^WhatsApp/ })).toHaveAttribute('href', /^https:\/\/wa\.me\/917075040406/);
    await expect(office.getByRole('link', { name: '+91 70750 40406' })).toHaveAttribute('href', 'tel:+917075040406');
    await expect(office.getByRole('link', { name: 'contact@hydholidays.com' })).toHaveAttribute('href', 'mailto:contact@hydholidays.com');
    await expect(office).toContainText('Monday to Saturday, 10:00 am – 7:30 pm IST');
    await expect(office).toContainText('Flat No. 406, 4th Floor, Gayathri Residency, KPHB 6th Phase Road, near MedPlus, Kukatpally, Hyderabad, Telangana 500085');
    await office.getByRole('link', { name: 'Get a quote' }).click();
    await expect(page.locator('#dq-title')).toBeVisible();
  });

  test('guides have no hover underline; FAQ panel beside its heading; office intro has the seal, place and full-width heading', async ({ page }, info) => {
    await setup(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    // hover feedback without underlines; a visible focus ring for keyboard users
    const card = page.locator('.hm-guides > li:not([hidden]) a').first();
    await card.hover();
    expect(await card.locator('h3').evaluate(e => getComputedStyle(e).textDecorationLine)).toBe('none');
    const more = page.locator('.hm-learn .hm-more');
    await more.hover();
    expect(await more.evaluate(e => getComputedStyle(e).textDecorationLine)).toBe('none');
    await card.focus();
    if (!isMobile(info)) expect(await card.evaluate(e => getComputedStyle(e).outlineStyle)).not.toBe('none');
    // FAQ: the heading and View all FAQs on the left, the questions in a white panel on the right
    const [head, qa, link] = await Promise.all(['.hm-faq-head', '.hm-faq .ab-qa', '.hm-faq > .hm-link'].map(s => page.locator(s).boundingBox()));
    expect(qa.x).toBeGreaterThan(head.x + head.width);
    expect(link.x).toBeLessThan(qa.x);
    expect(await page.locator('.hm-faq .ab-qa').evaluate(e => getComputedStyle(e).backgroundColor)).toBe('rgb(255, 255, 255)');
    const first = page.locator('.hm-faq details').first();
    await first.locator('summary').focus(); await page.keyboard.press('Enter');
    await expect(first).toHaveAttribute('open', '');
    expect(await first.evaluate(e => getComputedStyle(e).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)');
    await first.locator('summary').click();
    await expect(first).not.toHaveAttribute('open', '');
    // office: seal with "KPHB, Kukatpally", then the heading across the column
    await expect(page.locator('.hm-office-place')).toHaveText('KPHB, Kukatpally');
    const [place, h2, intro] = await Promise.all(['.hm-office-place', '#office-h', '.hm-office-intro'].map(s => page.locator(s).boundingBox()));
    expect(h2.y).toBeGreaterThan(place.y + place.height - 1);
    expect(h2.x).toBeLessThanOrEqual(intro.x + 1);
    // phones: everything stacks, nothing sideways, the last office link clears the contact bar
    for (const w of [320, 390, 768]) {
      await page.setViewportSize({ width: w, height: 800 });
      await page.goto('/');
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${w}px`).toBeLessThanOrEqual(0);
      const [h, q] = await Promise.all([page.locator('.hm-faq-head').boundingBox(), page.locator('.hm-faq .ab-qa').boundingBox()]);
      expect(q.y, `${w}px FAQ stacks`).toBeGreaterThan(h.y + h.height - 1);
      const last = page.locator('.hm-office-links a').last(); await last.scrollIntoViewIfNeeded();
      const bar = page.locator('.mbar');
      if (w <= 700 && await bar.isVisible()) { const b = await bar.boundingBox(), l = await last.boundingBox(); expect(l.y + l.height, `${w}px`).toBeLessThanOrEqual(b.y); }
    }
  });

  test('quote, planning, FAQ and office: one rule above a two-column table, steps, keyboard FAQ, actions clear of the bar', async ({ page }, info) => {
    await setup(page);
    await page.goto('/');
    // the travel-from-Hyderabad rule is said once; trips that end elsewhere say where
    await expect(page.locator('.hm-starts > p')).toContainText('Travel from Hyderabad to the start, and home from where the trip ends, isn’t included');
    await expect(page.locator('.hm-starts thead th')).toHaveText(['Trip', 'Starts in']);
    await expect(page.locator('#hm-starts tr', { hasText: 'Rajasthan' }).locator('td')).toHaveText('Jaipurends in Udaipur');
    await expect(page.locator('#hm-starts tr', { hasText: 'Kashmir' }).locator('.hm-ends')).toHaveCount(0);
    await expect(page.locator('.hm-terms dt')).toHaveText(['Starting price', 'Per person, twin sharing', 'Itinerary inclusions', 'Taxes']);
    await expect(page.locator('.hm-quote .hm-link')).toHaveAttribute('href', 'pricing.html');
    // planning: three steps, the button opens the enquiry, hotels and transfers next to it
    await expect(page.locator('.hm-steps h3')).toHaveText(['Tell us what you have in mind', 'Review your itinerary and quote', 'Book and stay in touch with your coordinator']);
    await expect(page.locator('.hm-steps')).toContainText('A 30% advance confirms the booking; the balance is due 21 days before departure');
    await expect(page.locator('.hm-plan-acts a[href="hotels.html"]')).toHaveText('Book hotels and transfers');
    await page.locator('.hm-plan-acts').getByRole('link', { name: 'Start planning my trip' }).click();
    await expect(page.locator('#dq-title')).toBeVisible();
    await page.locator('#dq-close').click();
    // FAQ: keyboard opens and closes a question; View all FAQs comes after the questions
    const q = page.locator('.hm-faq summary', { hasText: 'Where are your cancellation terms?' });
    await q.focus(); await page.keyboard.press('Enter');
    await expect(page.locator('.hm-faq details').last()).toHaveAttribute('open', '');
    await expect(page.locator('.hm-faq details').last().getByRole('link', { name: 'Cancellation & Refund Policy' })).toHaveAttribute('href', 'refund.html');
    await page.keyboard.press('Enter');
    await expect(page.locator('.hm-faq details').last()).not.toHaveAttribute('open', '');
    const after = await page.locator('.hm-faq > *').evaluateAll(els => els.map(e => e.className || e.tagName));
    expect(after.indexOf('hm-link')).toBeGreaterThan(after.indexOf('ab-qa'));
    await expect(page.locator('.hm-faq .hm-link')).toHaveText('View all FAQs');
    // every width: nothing sideways, the table fits, the office's last link clears the phone bar
    for (const w of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width: w, height: 800 });
      await page.goto('/');
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${w}px`).toBeLessThanOrEqual(0);
      const t = await page.locator('.hm-starts table').boundingBox(), p = await page.locator('.hm-starts').boundingBox();
      expect(t.x + t.width, `${w}px table fits`).toBeLessThanOrEqual(p.x + p.width + 1);
      const last = page.locator('.hm-office-links a').last();
      await last.scrollIntoViewIfNeeded();
      const bar = page.locator('.mbar');
      if (w <= 700 && await bar.isVisible()) { const b = await bar.boundingBox(), l = await last.boundingBox(); expect(l.y + l.height, `${w}px`).toBeLessThanOrEqual(b.y); }
    }
  });

  test('Find the right destination: same facts in the same order, guide links, keyboard disclosures, 4/2/1 columns', async ({ page }) => {
    await setup(page);
    const cards = page.locator('.hm-cmp > li:not([hidden])'); // the Domestic view (default)
    for (const [w, cols] of [[1440, 4], [1024, 2], [768, 2], [390, 1], [320, 1]]) {
      await page.setViewportSize({ width: w, height: 900 });
      await page.goto('/');
      await expect(cards).toHaveCount(4);
      const lay = await cards.evaluateAll(l => l.map(li => { const r = s => li.querySelector(s).getBoundingClientRect();
        return { top: Math.round(li.getBoundingClientRect().top), facts: Math.round(r('.hm-facts').top), guide: Math.round(r('.hm-guide').top), ratio: +(r('img').width / r('img').height).toFixed(2), wide: li.scrollWidth > li.clientWidth + 1 }; }));
      expect(lay.filter(c => c.top === lay[0].top).length, `${w}px columns`).toBe(cols);
      expect(lay.every(c => c.ratio === 1.6), `${w}px 16:10`).toBe(true);
      // each Trip details opens on its own, and closed cards keep their own height (no shared row stretching them)
      const heights = await cards.evaluateAll(l => l.map(li => Math.round(li.getBoundingClientRect().height)));
      for (let k = 0; k < 4; k++) {
        await cards.nth(k).locator('details summary').click();
        const st = await cards.evaluateAll(l => l.map(li => ({ open: li.querySelector('details').open, h: Math.round(li.getBoundingClientRect().height) })));
        expect(st.map(s => s.open), `${w}px open ${k}`).toEqual([0, 1, 2, 3].map(j => j === k));
        st.forEach((s, j) => { if (j !== k) expect(s.h, `${w}px card ${j} stays compact while ${k} is open`).toBe(heights[j]); });
        await cards.nth(k).locator('details summary').click();
      }
      // one "View all trips": beside the heading on desktop, after the cards on phones
      const all = page.locator('#choose .hm-choose-all');
      await expect(all).toHaveCount(1);
      await expect(all).toHaveAttribute('href', 'packages.html?r=in');
      const [a, h, g] = await Promise.all([all.boundingBox(), page.locator('#choose h2').boundingBox(), page.locator('.hm-cmp').boundingBox()]);
      if (w > 700) expect(a.y + a.height, `${w}px beside the heading`).toBeLessThanOrEqual(g.y);
      else expect(a.y, `${w}px under the cards`).toBeGreaterThanOrEqual(g.y + g.height);
      expect(lay.some(c => c.wide), `${w}px`).toBe(false);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${w}px`).toBeLessThanOrEqual(0);
    }
    for (const li of await cards.all()) await expect(li.locator('.hm-facts dt')).toHaveText(['Trip length', 'Best months', 'Best for']);
    await expect(cards.locator('.hm-guide')).toHaveText(['Read the Kashmir guide', 'Read the Kerala guide', 'Read the Goa guide', 'Read the Andaman guide']);
    await expect(cards.locator('.hm-guide').last()).toHaveAttribute('href', 'andaman-tour-packages-from-hyderabad.html');
    // Trip details: closed, opened with the keyboard, the guide link stays visible either way
    const d = cards.first().locator('details.hm-trip');
    await expect(d.locator('dd').first()).toBeHidden();
    await d.locator('summary').focus(); await page.keyboard.press('Enter');
    await expect(d).toHaveAttribute('open', '');
    await expect(d.locator('dt')).toHaveText(['Starts in', 'Pace', 'Highlights']);
    await expect(d.locator('dd').first()).toHaveText('Srinagar');
    await expect(cards.first().locator('.hm-guide')).toBeVisible();
    await page.keyboard.press('Space');
    await expect(d).not.toHaveAttribute('open', '');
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

test.describe('blog', () => {
  const POSTS = JSON.parse(fs.readFileSync(path.join(ROOT, 'blog', 'posts.json'), 'utf8'));
  const GULMARG = '/blog/2026-11-23-gulmarg-sonamarg-first-snowfall-kashmir-winter.html';
  const HORNBILL = '/blog/2026-11-30-hornbill-festival-2026-kisama-nagaland.html';
  const shown = page => page.locator('#jr-list > li:not([hidden])');
  // wa.me links open WhatsApp in a new tab: keep the test on the page, but let the site's own click handlers run first
  const stayHere = page => page.evaluate(() => document.addEventListener('click', e => { if (e.target.closest('a[href*="wa.me"]')) e.preventDefault(); }));

  test('listing: one H1, a lead story and every story in the page; Show more reveals the rest', async ({ page }) => {
    await setup(page);
    await page.goto('/blog.html');
    await expect(page.locator('h1')).toHaveText('Journeys worth taking');
    await expect(page.locator('.jr-card--lead .jr-title a')).toHaveCount(1);
    await expect(page.locator('#jr-list > li')).toHaveCount(POSTS.length);
    for (const p of POSTS) await expect(page.locator(`#jr-list a[href="${p.file}"]`)).toHaveCount(1);
    const first = Math.min(12, POSTS.length);
    await expect(shown(page)).toHaveCount(first);
    await expect(page.locator('#jr-status')).toHaveText(`Showing ${first} of ${POSTS.length} stories`);
    if (POSTS.length > 12) {
      await page.locator('#jr-showmore').click();
      await expect(shown(page)).toHaveCount(Math.min(24, POSTS.length));
      await expect(page.locator(`#jr-list > li:nth-child(13) .jr-title a`)).toBeFocused();
    }
  });

  test('listing: type buttons, search, empty state and region tiles narrow the list and the address', async ({ page }) => {
    await setup(page);
    await page.goto('/blog.html');
    const count = c => POSTS.filter(p => p.category === c).length;
    await page.getByRole('button', { name: /^Travel advisories/ }).click();
    await expect(shown(page)).toHaveCount(count('Travel advisory'));
    await expect(page.getByRole('button', { name: /^Travel advisories/ })).toHaveAttribute('aria-pressed', 'true');
    await expect(page).toHaveURL(/\?c=advisories#stories$/);
    // keyboard: the type buttons are real buttons
    await page.getByRole('button', { name: /^All stories/ }).focus();
    await page.keyboard.press('Enter');
    await expect(shown(page)).toHaveCount(Math.min(12, POSTS.length));
    await page.locator('#jr-q').fill('sikkim');
    await expect(shown(page)).toHaveCount(POSTS.filter(p => /sikkim/i.test([p.title, p.description, p.place, p.topic].join(' '))).length);
    await expect(page.locator('#jr-status')).toHaveText(/stories found|story found/);
    await page.locator('#jr-q').fill('zzqx');
    await expect(page.locator('#jr-empty')).toBeVisible();
    await expect(shown(page)).toHaveCount(0);
    await page.getByRole('button', { name: 'Clear search and filters' }).click();
    await expect(page.locator('#jr-empty')).toBeHidden();
    await expect(page.locator('#jr-q')).toHaveValue('');
    // a region tile filters to that region and shows a chip that removes it
    const ne = POSTS.filter(p => p.region === 'North-east').length;
    await page.locator('.jr-tile[data-jr-r="north-east"]').click();
    await expect(shown(page)).toHaveCount(ne);
    await expect(page.locator('#jr-region')).toHaveText('North-east');
    await page.locator('#jr-region').click();
    await expect(page.locator('#jr-region')).toBeHidden();
    await expect(page.locator('#jr-all-h')).toBeFocused();
  });

  test('listing: a shared filtered address opens filtered; package cards show live catalogue prices', async ({ page, request }) => {
    await setup(page);
    await page.goto('/blog.html?c=offers#stories');
    await expect(shown(page)).toHaveCount(POSTS.filter(p => p.category === 'Offers').length);
    await expect(page.getByRole('button', { name: /^Offers/ })).toHaveAttribute('aria-pressed', 'true');
    const cards = page.locator('.jr-pkgs-cards .pkg-f');
    await expect(cards).toHaveCount(3);
    for (const c of await cards.all()) {
      await expect(c.locator('.f-amt b')).toHaveText(/^₹[\d,]+$/);
      const href = await c.locator('a.f-go').getAttribute('href');
      expect((await request.get('/' + href)).status(), href).toBe(200);
    }
  });

  test('article: breadcrumb, cover, contents that stay on the page, live package card and share', async ({ page, context }, info) => {
    await setup(page);
    await page.goto(GULMARG);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('.jr-crumb a', { hasText: 'Destinations' })).toHaveAttribute('href', 'blog.html?c=destinations#stories');
    const cover = page.locator('.jr-cover img');
    await expect(cover).toHaveAttribute('fetchpriority', 'high');
    expect(await cover.getAttribute('alt')).toMatch(/Gulmarg/);
    expect(await cover.evaluate(i => i.naturalWidth)).toBeGreaterThan(0);
    // contents: open beside the text on wide screens, closed on phones; links keep this page
    const toc = page.locator('.jr-toc details');
    if (isMobile(info)) { await expect(toc).not.toHaveAttribute('open', ''); await toc.locator('summary').click(); }
    else await expect(toc).toHaveAttribute('open', '');
    await page.locator('.jr-toc a', { hasText: 'Weather outlook' }).click();
    await expect(page).toHaveURL(new RegExp(GULMARG.replace(/\./g, '\\.') + '#weather-outlook-and-crowds$'));
    await expect.poll(() => page.locator('#weather-outlook-and-crowds').evaluate(h => Math.round(h.getBoundingClientRect().top))).toBeGreaterThanOrEqual(68);
    if (!isMobile(info)) await expect(page.locator('.jr-toc a[aria-current="true"]')).toHaveText(/Weather outlook/);
    // the skip link stays on this page despite <base href="/">
    await expect(page.locator('a.skip')).toHaveAttribute('href', GULMARG + '#top');
    // the Kashmir card comes from the catalogue
    await expect(page.locator('.jr-aside .pkg-f .f-amt b')).toHaveText(/^₹[\d,]+$/);
    await expect(page.locator('.jr-aside .pkg-f h3')).toHaveText('Kashmir');
    // share
    const share = await page.locator('[data-jr-share]').getAttribute('href');
    expect(decodeURIComponent(share)).toContain(SITE + GULMARG.slice(1));
    if (info.project.name === 'chromium') {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      await page.getByRole('button', { name: 'Copy link' }).click();
      await expect(page.locator('.jr-copied')).toHaveText('Link copied');
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(SITE + GULMARG.slice(1));
    }
  });

  test('article analytics: a share is not a WhatsApp contact, reading to the end is counted once', async ({ page }) => {
    await setup(page);
    await page.goto(GULMARG);
    await stayHere(page);
    await page.locator('[data-jr-share]').click();
    let ev = await events(page);
    expect(ev.filter(e => e[1] === 'whatsapp_click')).toHaveLength(0);
    expect(ev.filter(e => e[1] === 'share' && e[2].method === 'whatsapp')).toHaveLength(1);
    await page.locator('.jr-help a.wa-go').click();
    ev = await events(page);
    expect(ev.filter(e => e[1] === 'whatsapp_click')).toHaveLength(1);
    expect(decodeURIComponent(await page.locator('.jr-help a.wa-go').getAttribute('href'))).toContain('"Gulmarg and Sonamarg get first snow of the season"');
    await page.locator('[data-jr-end]').scrollIntoViewIfNeeded();
    await expect.poll(async () => (await events(page)).filter(e => e[1] === 'blog_read_complete').length).toBe(1);
    await page.evaluate(() => scrollTo(0, 0)); await page.locator('[data-jr-end]').scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
    expect((await events(page)).filter(e => e[1] === 'blog_read_complete')).toHaveLength(1);
  });

  test('a story with no photo or package: place plate, quote card that opens the popup, related page link', async ({ page }) => {
    await setup(page);
    await page.goto(HORNBILL);
    await expect(page.locator('.jr-cover')).toHaveCount(0);
    await expect(page.locator('.jr-aside .pkg-f')).toHaveCount(0);
    await expect(page.locator('.jr-aside-h')).toHaveText('Planning a trip around this?');
    await expect(page.locator('.jr-aside .jr-arrow')).toHaveCount(1);
    await page.locator('.jr-aside button[data-plan]').click();
    await expect(page.locator('dialog.enq-dlg')).toBeVisible();
  });

  test('every post: structured data, honest photo, three other stories and working older/newer links', async ({ request }) => {
    for (const [i, p] of POSTS.entries()) {
      const html = await (await request.get('/' + p.file)).text();
      const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
      const art = ld.find(o => /Article/.test(o['@type'])), crumbs = ld.find(o => o['@type'] === 'BreadcrumbList');
      expect(art.headline, p.file).toBe(p.title);
      expect(art.image[0], p.file).toBe(SITE + (p.image ? `images/${p.image}.jpg` : 'images/brand/og-default.jpg'));
      expect(crumbs.itemListElement.map(x => x.name), p.file).toEqual(['Home', 'Blog', p.title]);
      expect((html.match(/class="jr-cover"/g) || []).length, p.file).toBe(p.image ? 1 : 0);
      const more = html.split('class="jr-more-grid"')[1].split('</div></section>')[0].split('class="jr-pn"')[0];
      const links = [...more.matchAll(/class="jr-title"><a href="([^"]+)"/g)].map(m => m[1]);
      expect(links, p.file).toHaveLength(Math.min(3, POSTS.length - 1));
      expect(links, p.file).not.toContain(p.file);
      if (POSTS[i + 1]) expect(html, p.file).toContain(`class="jr-pn-old" href="${POSTS[i + 1].file}"`);
      if (POSTS[i - 1]) expect(html, p.file).toContain(`class="jr-pn-new" href="${POSTS[i - 1].file}"`);
    }
  });

  test('blog pages fit a 320px screen and motion stops with reduced motion', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.route(/googletagmanager|google-analytics/, r => r.fulfill({ status: 204, body: '' }));
    for (const u of ['/blog.html', GULMARG, HORNBILL]) {
      await page.goto(u);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), u).toBeLessThanOrEqual(0);
      expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior), u).toBe('auto');
      expect(await page.locator('.jr-card .jr-media img, .jr-cover img').first().evaluate(i => getComputedStyle(i).transitionDuration).catch(() => '0s'), u).toBe('0s');
    }
    await ctx.close();
  });
});

test.describe('homepage reviews', () => {
  // TEST DATA ONLY: swapped into app.js in the browser to check the layout; never written to the site.
  const SAMPLE = [1, 2, 3, 4].map(i => ({ name: `Test reviewer ${i}`, date: 'November 2026', stars: i === 2 ? 4 : 5,
    text: i === 3 ? 'TEST ONLY: a much longer test excerpt that keeps going so the card has to wrap over several lines and still keep its name and link at the bottom of the card.' : `TEST ONLY excerpt ${i}.`,
    url: `https://example.org/test-review-${i}`, source: 'Google', checked: '2026-12-08' }));
  const withReviews = async (page, list, profile = 'https://maps.app.goo.gl/TESTONLY') => page.route(/\/app\.js$/, async r => {
    const body = (await (await r.fetch()).text()).replace('const REVIEWS=[];', `const REVIEWS=${JSON.stringify(list)};`).replace("const GOOGLE_PROFILE='';", `const GOOGLE_PROFILE=${JSON.stringify(profile)};`);
    await r.fulfill({ status: 200, contentType: 'application/javascript', body });
  });

  test('the published page shows no reviews until verified ones are added, and the section sits before the FAQ', async ({ page }) => {
    await setup(page);
    await page.goto('/');
    await expect(page.locator('#reviews')).toBeHidden();
    await expect(page.locator('#reviews .rev')).toHaveCount(0);
    const order = await page.evaluate(() => [...document.querySelectorAll('main > section')].map(s => s.id || s.className.split(' ')[0]));
    expect(order.indexOf('reviews')).toBe(order.indexOf('hm-plan') + 1);
    expect(order.indexOf('hm-learn')).toBe(order.indexOf('reviews') + 1);
  });

  test('with verified reviews: three, two or one columns, readable stars, attribution and keyboard order', async ({ page }) => {
    await setup(page);
    await withReviews(page, [...SAMPLE, { name: 'No link', stars: 5, text: 'TEST ONLY unlinked', url: '' }]);
    for (const [w, cols] of [[1440, 3], [768, 2], [390, 1], [320, 1]]) {
      await page.setViewportSize({ width: w, height: 900 });
      await page.goto('/');
      await expect(page.locator('#reviews')).toBeVisible();
      await expect(page.locator('#reviews .rev')).toHaveCount(4); // the unlinked entry is dropped
      await expect(page.locator('#reviews h2')).toHaveText('What travellers say');
      const tops = await page.locator('#reviews .revs > li').evaluateAll(l => l.slice(0, 3).map(x => Math.round(x.getBoundingClientRect().top)));
      expect(tops.filter(t => t === tops[0]).length, `${w}px`).toBe(cols);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${w}px`).toBeLessThanOrEqual(0);
    }
    await expect(page.locator('#reviews .stars').nth(1)).toHaveAttribute('aria-label', 'Rated 4 out of 5');
    await expect(page.locator('#reviews .who a').first()).toHaveAttribute('href', 'https://example.org/test-review-1');
    await expect(page.locator('#reviews-more')).toHaveAttribute('href', 'https://maps.app.goo.gl/TESTONLY');
    await expect(page.locator('#reviews-more')).toHaveText(/Read more reviews on Google/);
    // keyboard: Google link, then each review's link in reading order
    await page.locator('#reviews-more').focus();
    for (let i = 1; i <= 4; i++) { await page.keyboard.press('Tab'); await expect(page.locator(':focus')).toHaveAttribute('href', `https://example.org/test-review-${i}`); }
  });

  test('fewer than three usable reviews, or an unverified profile link, stay unpublished', async ({ page }) => {
    await setup(page);
    await withReviews(page, SAMPLE.slice(0, 2), 'https://example.org/not-google');
    await page.goto('/');
    await expect(page.locator('#reviews')).toBeHidden();
    await page.unroute(/\/app\.js$/);
    await withReviews(page, SAMPLE, 'https://example.org/not-google');
    await page.goto('/');
    await expect(page.locator('#reviews')).toBeVisible();
    await expect(page.locator('#reviews-more')).toBeHidden();
  });
});

test.describe('image loading', () => {
  test('package page: WebP lead photo (square on phones) first; itinerary photos wait until scrolled near', async ({ page }, info) => {
    await setup(page);
    await page.goto('/kashmir-5n6d-tour-package.html');
    const lead = page.locator('.pk-hero picture');
    await expect(lead.locator('source[media="(max-width:480px)"]')).toHaveAttribute('srcset', 'images/kashmir-pahalgam-sq.webp');
    await expect(lead.locator('source:not([media])')).toHaveAttribute('srcset', 'images/kashmir-pahalgam.webp');
    await expect(lead.locator('img')).toHaveAttribute('fetchpriority', 'high');
    expect(await lead.locator('img').evaluate(i => i.currentSrc)).toMatch(isMobile(info) ? /kashmir-pahalgam-sq\.webp$/ : /kashmir-pahalgam\.webp$/);
    const days = page.locator('.pk-days img');
    const last = days.last();
    await expect(last).toHaveAttribute('data-src', /\.jpg$/);
    expect(await last.evaluate(i => i.currentSrc)).toBe('');
    await last.scrollIntoViewIfNeeded();
    await expect.poll(() => last.evaluate(i => i.complete && i.naturalWidth)).toBeGreaterThan(0);
  });

  test('homepage: only the first hero photo up front; lower photos and the other region wait', async ({ page }) => {
    await setup(page);
    await page.goto('/');
    const loaded = sel => page.locator(sel).evaluateAll(l => l.filter(i => i.currentSrc).length);
    // right after load: hero photo 1 only (photo 2 follows about 2s later, photo 3 once photo 2 shows)
    expect(await page.locator('#slides .slide').nth(0).locator('img').evaluate(i => i.complete && i.naturalWidth)).toBeGreaterThan(0);
    expect(await loaded('#slides .slide:nth-child(3) img')).toBe(0);
    expect(await loaded('.hm-cmp img, .hm-guides img')).toBe(0);
    // scroll past each card (on phones they are stacked in one column)
    const pass = async () => { for (const li of await page.locator('.hm-cmp > li:not([hidden])').all()) await li.scrollIntoViewIfNeeded(); };
    await pass();
    await expect.poll(() => loaded('.hm-cmp > li:not([hidden]) img')).toBe(4);
    expect(await loaded('.hm-cmp > li[hidden] img')).toBe(0); // International cards load only when shown
    await page.getByRole('tab', { name: 'International' }).click();
    await pass();
    await expect.poll(() => loaded('.hm-cmp > li:not([hidden]) img')).toBe(3);
  });

  test('without JavaScript the deferred photos still show', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.route(/googletagmanager|google-analytics/, r => r.fulfill({ status: 204, body: '' }));
    // with scripting off, the <noscript> copies are real images
    const shown = sel => page.locator(sel).evaluateAll(l => l.filter(i => i.complete && i.naturalWidth > 0).length);
    await page.goto('/');
    await page.locator('.hm-guides').scrollIntoViewIfNeeded();
    await expect.poll(() => shown('.hm-guides > li:not([hidden]) noscript img')).toBe(3);
    await page.goto('/kashmir-5n6d-tour-package.html');
    await page.locator('.pk-days').scrollIntoViewIfNeeded();
    await expect.poll(() => shown('.pk-days noscript img')).toBeGreaterThan(0);
    await ctx.close();
  });
});

test.describe('find the right destination: International view', () => {
  test('three equal columns fill the row; the shared guide shows once; opening one card leaves the others compact', async ({ page }) => {
    await setup(page);
    for (const [w, cols] of [[1440, 3], [1024, 3], [768, 2], [390, 1]]) {
      await page.setViewportSize({ width: w, height: 900 });
      await page.goto('/?tab=i');
      const cards = page.locator('.hm-cmp > li:not([hidden])');
      await expect(cards).toHaveCount(3);
      const box = await cards.evaluateAll(l => l.map(li => { const r = li.getBoundingClientRect(); return { top: Math.round(r.top), w: Math.round(r.width), right: Math.round(r.right) }; }));
      expect(box.filter(b => b.top === box[0].top).length, `${w}px columns`).toBe(cols);
      if (cols === 3) {
        expect(new Set(box.map(b => b.w)).size, `${w}px equal widths`).toBe(1);
        const grid = await page.locator('.hm-cmp').boundingBox();
        expect(Math.abs(box[2].right - (grid.x + grid.width)), `${w}px fills the row`).toBeLessThanOrEqual(1);
      }
      await expect(cards.locator('.hm-guide')).toHaveCount(0);
      await expect(page.locator('#choose-guide')).toBeVisible();
      await expect(page.locator('#choose-guide')).toHaveAttribute('href', 'international-tour-packages-from-hyderabad.html');
      const before = await cards.evaluateAll(l => l.map(li => Math.round(li.getBoundingClientRect().height)));
      await cards.nth(1).locator('summary').focus(); await page.keyboard.press('Enter');
      const after = await cards.evaluateAll(l => l.map(li => Math.round(li.getBoundingClientRect().height)));
      expect(after[1]).toBeGreaterThan(before[1]);
      expect([after[0], after[2]], `${w}px neighbours`).toEqual([before[0], before[2]]);
    }
    await page.goto('/');
    await expect(page.locator('#choose-guide')).toBeHidden(); // Domestic cards keep their own guide links
  });
});

test.describe('phone usability fixes', () => {
  test('the trip finder destination field is on the first screen, above the contact bar', async ({ browser }) => {
    for (const [w, h] of [[320, 568], [390, 844]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });
      const page = await ctx.newPage();
      await page.route(/googletagmanager|google-analytics/, r => r.fulfill({ status: 204, body: '' }));
      await page.goto('/');
      const [dest, bar] = await Promise.all([page.locator('#qs-to').boundingBox(), page.locator('.mbar').boundingBox()]);
      expect(dest.y + dest.height, `${w}x${h}`).toBeLessThanOrEqual(bar.y);
      await ctx.close();
    }
  });

  test('cancellation charges and the destination comparison never need a sideways swipe', async ({ page }) => {
    await setup(page);
    for (const w of [320, 390, 768]) {
      await page.setViewportSize({ width: w, height: 800 });
      for (const [u, sel] of [['/kashmir-5n6d-tour-package.html', 'table.cancel'], ['/kashmir-tour-packages-from-hyderabad.html', 'table.cmp']]) {
        await page.goto(u);
        const r = await page.locator(sel).evaluate(t => { const box = t.closest('.tbl'); return { scrolls: box.scrollWidth > box.clientWidth + 1, page: document.documentElement.scrollWidth - innerWidth }; });
        expect(r, `${u} at ${w}px`).toEqual({ scrolls: false, page: 0 });
      }
      // the stacked comparison still names every value
      const labels = await page.locator('table.cmp tbody td').evaluateAll(tds => tds.map(td => td.dataset.label));
      expect(labels.every(Boolean)).toBe(true);
    }
  });
});

test.describe('hotels & transfers and contact pages', () => {
  const day = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

  test('hotels: dates are checked, tabs keep answers, one request covers a hotel and a transfer, and success waits for the server', async ({ page }) => {
    const sent = await setup(page);
    await page.goto('/hotels.html');
    await page.locator('.hq-send').click();
    await expect(page.locator('#hq-dest')).toBeFocused();
    await expect(page.locator('#hq-in-e')).toHaveText('Choose a check-in date.');
    await page.fill('#hq-dest', 'Goa');
    await page.fill('#hq-in', day(-2)); await page.fill('#hq-out', day(-3));
    await page.locator('.hq-send').click();
    await expect(page.locator('#hq-in-e')).toHaveText('Check-in can’t be in the past.');
    await expect(page.locator('#hq-out-e')).toHaveText('Check-out must be after check-in.');
    await page.fill('#hq-in', day(10)); await page.locator('#hq-in').dispatchEvent('change');
    await expect(page.locator('#hq-out')).toHaveValue(day(12));
    // rooms and guests: a child adds an age choice; Escape closes the panel back to its button
    await page.locator('#hq-g').click();
    await page.getByRole('button', { name: 'Children: one more' }).click();
    await expect(page.locator('#hq-ages select')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(page.locator('#hq-g')).toBeFocused();
    await expect(page.locator('#hq-g')).toHaveText('1 room · 2 adults · 1 child');
    // arrow keys move between tabs and the hotel answers stay
    await page.locator('#hq-t-hotel').focus(); await page.keyboard.press('ArrowRight');
    await expect(page.locator('#hq-t-transfer')).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('.hq-send')).toHaveText('Request transfer quote');
    await page.locator('label', { hasText: 'Airport pickup and drop' }).click();
    await expect(page.locator('#hq-ret')).toBeVisible();
    await page.fill('#hq-from', 'Goa airport'); await page.fill('#hq-to', 'Baga'); await page.fill('#hq-date', day(10)); await page.fill('#hq-ret', day(8));
    await page.locator('#hq-t-both').click();
    await expect(page.locator('#hq-dest')).toHaveValue('Goa');
    await page.fill('#hq-n', 'QA TEST, please ignore'); await page.fill('#hq-ph', '98765 43210');
    await page.locator('.hq-send').click();
    await expect(page.locator('#hq-ret-e')).toHaveText('The return can’t be before the first transfer.');
    expect(sent.length).toBe(0);
    await page.fill('#hq-ret', day(15));
    // the WhatsApp text carries the trip, never the name or number
    const wa = new URL(await page.locator('#hq-wa').getAttribute('href')).searchParams.get('text');
    expect(wa).toContain('hotel accommodation in Goa');
    expect(wa).toContain('an airport pickup and drop from Goa airport to Baga');
    expect(wa).not.toMatch(/QA TEST|98765/);
    await page.locator('.hq-send').click();
    await expect(page.locator('.hq-state.ok')).toBeFocused();
    expect(sent.length).toBe(1);
    expect(sent[0]).toMatchObject({ form: 'hotels_page', kind: 'both', service: 'Hotel and transfer quote', destination: 'Goa', phone: '+91 98765 43210' });
    expect(sent[0].details).toContain('Child 1 age: 5');
    expect(sent[0].details).toContain('Transfer: airport pickup and drop');
    await expect(page.locator('.hq-ref')).toContainText(sent[0].lead_id);
    // the vehicle picker fills the form
    await page.goto('/hotels.html');
    await page.locator('[data-hq-veh="Tempo traveller"]').click();
    await expect(page.locator('#hq-t-transfer')).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#hq-veh')).toHaveValue('Tempo traveller');
  });

  test('hotels: a failed send keeps the details and offers the same request on WhatsApp', async ({ page }) => {
    const sent = await setup(page, { fail: true });
    await page.goto('/hotels.html');
    await page.fill('#hq-dest', 'Kerala'); await page.fill('#hq-in', day(20)); await page.locator('#hq-in').dispatchEvent('change');
    await page.fill('#hq-n', 'QA TEST, please ignore'); await page.fill('#hq-ph', '98765 43210');
    await page.locator('.hq-send').click();
    await expect(page.locator('.hq-state.bad')).toBeFocused();
    await expect(page.locator('.hq-state.ok')).toHaveCount(0);
    await expect(page.locator('#hq-dest')).toHaveValue('Kerala');
    const wa = new URL(await page.locator('[data-hq-fallback]').getAttribute('href')).searchParams.get('text');
    expect(wa).toContain('Ref: ' + sent[0].lead_id);
  });

  test('contact: service tiles change the questions and keep answers; errors sit under their fields; the email says which service', async ({ page }) => {
    const sent = await setup(page);
    await page.goto('/contact.html');
    const tile = v => page.locator(`label:has(input[name=ct-svc][value=${v}])`).click();
    await tile('custom');
    await expect(page.locator('#ct-c-i')).toBeVisible();
    await expect(page.locator('#f-dest')).toBeHidden();
    await expect(page.locator('.ct-send')).toHaveText('Let’s plan my holiday');
    await expect(page.locator('#ct-chosen')).toHaveText('Custom holiday');
    expect(new URL(await page.locator('#ct-wa-svc').getAttribute('href')).searchParams.get('text')).toContain('planned around my own ideas');
    await tile('holiday'); await page.fill('#f-dest', 'Kashmir'); await tile('hotel'); await tile('holiday');
    await expect(page.locator('#f-dest')).toHaveValue('Kashmir');
    // the field's name is its label only; the error is described separately
    await page.locator('#enq [type=submit]').click();
    await expect(page.getByRole('textbox', { name: 'Full name (required)' })).toBeFocused();
    await expect(page.locator('#f-name')).toHaveAttribute('aria-describedby', 'f-name-e');
    await tile('general');
    await page.locator('#enq [type=submit]').click();
    await expect(page.locator('#f-msg-e')).toBeVisible();
    await tile('hotel');
    await page.fill('#ct-t-c', 'Goa'); await page.fill('#ct-t-f', day(5));
    await page.fill('#f-name', 'QA TEST, please ignore'); await page.fill('#f-phone', '98765 43210');
    await expect(page.locator('#f-msg-e')).toBeHidden();
    await page.locator('#enq [type=submit]').click();
    await expect(page.locator('#ok')).toBeFocused();
    expect(sent[0]).toMatchObject({ form: 'contact_page', kind: 'hotel', service: 'Hotels & transfers', destination: 'Goa' });
    expect(sent[0].details).toContain('Needs: A hotel');
  });

  test('contact: a failed send keeps everything and Try again sends once more', async ({ page }) => {
    const sent = await setup(page, { fail: true });
    await page.goto('/contact.html');
    await page.fill('#f-name', 'QA TEST, please ignore'); await page.fill('#f-phone', '98765 43210'); await page.fill('#f-msg', 'QA test message');
    await page.locator('#enq [type=submit]').click();
    await expect(page.locator('#fail')).toBeFocused();
    await expect(page.locator('#ok')).toBeHidden();
    await expect(page.locator('#f-msg')).toHaveValue('QA test message');
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect.poll(() => sent.length).toBe(2);
  });

  test('contact and hotels pages have breadcrumb data and keep the business details', async ({ page }) => {
    for (const [url, type] of [['/contact.html', 'ContactPage'], ['/hotels.html', 'Service']]) {
      await page.goto(url);
      const ld = await page.locator('script[type="application/ld+json"]').evaluateAll(s => s.map(x => JSON.parse(x.textContent)['@type']));
      expect(ld, url).toContain('BreadcrumbList');
      expect(ld, url).toContain(type);
      await expect(page.locator('main a[href="tel:+917075040406"]').first(), url).toBeVisible();
    }
    await page.goto('/contact.html');
    await expect(page.locator('main')).toContainText('Flat No. 406, 4th Floor, Gayathri Residency, KPHB 6th Phase Road, near MedPlus, Kukatpally, Hyderabad, Telangana 500085');
    await expect(page.locator('main')).toContainText('Monday to Saturday, 10:00 am – 7:30 pm');
  });
});
