'use strict';
// Blog: the listing (blog.html) and every article (blog/*.html), rendered from blog/posts.json.
// marketing/blog.js calls rebuild() after it adds an article. Run this file to re-render every page:
//   node scripts/build-blog.js
//
// Each post in posts.json: date, file, title, description, category, topic, sources (URLs), and
//   body: { summary, sections: [{ heading, paragraphs, bullets }], what_to_do, sources: [{ title, url }], related }
// Optional (left out when unknown, never guessed):
//   place    where the story happens, as readers know it ("Gulmarg, Kashmir")
//   region   one of REGIONS
//   image    a key of PHOTOS, only when that photo shows the place the article is about
//   package  a destination group (or package name) from the catalogue in app.js, only when it goes there
//   dates    the event or rule dates as the article states them ("1–10 December 2026", "From 1 January 2027")
//   glance   [{ label, value }]: short confirmed facts shown at the top of the article
// Posts written before the redesign have no body; it is read back from their HTML the first time.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const BLOG = path.join(ROOT, 'blog');
const POSTS_FILE = path.join(BLOG, 'posts.json');
const SITE = 'https://www.hydholidays.com/';
const SHOW = 12; // stories listed before "Show more"

const REGIONS = ['North India', 'North-east', 'East & central', 'West India', 'South India', 'All India', 'Abroad'];
const CATS = {
  'Destinations': { key: 'destinations', cls: 'dest', label: 'Destinations' },
  'Travel advisory': { key: 'advisories', cls: 'adv', label: 'Travel advisories' },
  'Offers': { key: 'offers', cls: 'off', label: 'Offers' },
};
// Destination photos (images/<key>.jpg, 800 x 450) with what they show, from credits.html.
const PHOTOS = {
  'kashmir': { caption: 'Dal Lake, Srinagar', alt: 'Houseboats on Dal Lake in Srinagar' },
  'kashmir-srinagar': { caption: 'Dal Lake at Hazratbal, Srinagar', alt: 'Dal Lake at Hazratbal, Srinagar' },
  'kashmir-gulmarg': { caption: 'Gulmarg, Kashmir', alt: 'A snow-covered meadow and a green footbridge at Gulmarg, Kashmir' },
  'kashmir-sonamarg': { caption: 'Sonamarg, Kashmir', alt: 'The valley at Sonamarg, Kashmir' },
  'kashmir-pahalgam': { caption: 'Pahalgam valley, Kashmir', alt: 'The Pahalgam valley in Kashmir' },
  'kerala': { caption: 'Kerala backwaters', alt: 'Houseboats on the Kerala backwaters' },
  'kerala-alleppey': { caption: 'Houseboat at Nedumudy, Alleppey', alt: 'A houseboat on the backwaters near Alleppey' },
  'kerala-munnar': { caption: 'Tea gardens, Munnar', alt: 'Tea gardens on the hills of Munnar' },
  'kerala-thekkady': { caption: 'Periyar Lake, Thekkady', alt: 'Periyar Lake at Thekkady' },
  'kerala-kochi': { caption: 'Chinese fishing nets, Fort Kochi', alt: 'Chinese fishing nets at sunset in Fort Kochi' },
  'goa': { caption: 'Mandrem Beach, Goa', alt: 'Mandrem Beach and river in Goa' },
  'andaman': { caption: 'Radhanagar Beach, Havelock Island', alt: 'Radhanagar Beach on Havelock Island, Andaman' },
  'ooty-train': { caption: 'Nilgiri Mountain Railway on a bridge', alt: 'The Nilgiri Mountain Railway toy train crossing a stone bridge' },
  'ooty-lake': { caption: 'Boating on Ooty Lake', alt: 'Boats on Ooty Lake' },
  'mysore-palace': { caption: 'Mysore Palace', alt: 'Mysore Palace (Amba Vilas)' },
  'sik-tsomgo': { caption: 'Tsomgo (Changu) Lake, East Sikkim', alt: 'Tsomgo Lake below snowy slopes in East Sikkim' },
  'sik-gangtok': { caption: 'Rumtek Monastery near Gangtok, East Sikkim', alt: 'Rumtek Monastery near Gangtok, Sikkim' },
  'sik-tigerhill': { caption: 'Tiger Hill, Darjeeling', alt: 'The view from Tiger Hill, Darjeeling' },
  'lad-leh': { caption: 'Leh Palace, Ladakh', alt: 'Leh Palace above the town of Leh, Ladakh' },
  'gt-taj': { caption: 'Taj Mahal, Agra', alt: 'The Taj Mahal in Agra' },
  'up-varanasi': { caption: 'The ghats, Varanasi', alt: 'Boats moored along the ghats in Varanasi' },
  'gj-somnath': { caption: 'Somnath Temple, Gujarat', alt: 'Somnath Temple on the coast of Gujarat' },
  'pb-golden': { caption: 'Harmandir Sahib (Golden Temple), Amritsar', alt: 'The Golden Temple in Amritsar' },
  'ne-nohkalikai': { caption: 'Nohkalikai Falls, Meghalaya', alt: 'Nohkalikai Falls in Meghalaya' },
  'himachal-solang': { caption: 'Solang Valley, Manali', alt: 'Solang Valley near Manali, Himachal Pradesh' },
  'raj-hawamahal': { caption: 'Hawa Mahal, Jaipur', alt: 'The facade of Hawa Mahal in Jaipur' },
};

// ---- Catalogue (app.js) ----
const app = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
const P = Function('return ' + app.match(/const P=(\[[\s\S]*?\]);/)[1])();
const PACKAGE_GROUPS = [...new Set(P.map(x => x.grp || x.n))];
const pkgSlug = x => (x.s || x.n.toLowerCase()) + '-tour-package.html';
const pkgFirst = g => P.filter(x => (x.grp || x.n) === g).sort((a, b) => parseInt(a.d, 10) - parseInt(b.d, 10))[0];

// ---- Text helpers ----
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const un = s => String(s).replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').trim();
const date = (iso, month) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month, year: 'numeric', timeZone: 'UTC' });
const longDate = iso => date(iso, 'long'), shortDate = iso => date(iso, 'short');
const slugify = s => s.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'section';
const regionKey = r => slugify(r || '');
const cat = p => CATS[p.category] || { key: slugify(p.category), cls: 'dest', label: p.category };
const shortPlace = p => (p.place || p.region || 'India').split(',')[0].trim();
const bodyText = b => [b.summary, ...b.sections.flatMap(s => [s.heading, ...s.paragraphs, ...s.bullets]), ...b.what_to_do].join(' ');
const minutes = p => Math.max(1, Math.round(bodyText(p.body).split(/\s+/).filter(Boolean).length / 200));
const wordCount = p => bodyText(p.body).split(/\s+/).filter(Boolean).length;
const pageTitle = f => { try { return un(fs.readFileSync(path.join(ROOT, f), 'utf8').match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1]); } catch { return 'Our tour packages'; } };
const WA = 'https://wa.me/917075040406?text=';

// ---- Posts written before the redesign: read their text back from the old page once ----
function readBody(p) {
  const h = fs.readFileSync(path.join(ROOT, p.file), 'utf8');
  const art = (h.match(/<article class="prose">([\s\S]*?)<\/article>/) || [])[1];
  if (!art) throw new Error(`${p.file}: no body in posts.json and no old article to read it from`);
  const all = s => [...s.matchAll(/<li>([\s\S]*?)<\/li>/g)].map(m => un(m[1]));
  const sections = art.split('<h2>What to do</h2>')[0].split('<h2>').slice(1).map(s => {
    const [heading, rest] = s.split('</h2>');
    return { heading: un(heading), paragraphs: [...rest.matchAll(/<p>([\s\S]*?)<\/p>/g)].map(m => un(m[1])), bullets: all(rest) };
  });
  const srcs = (art.match(/<h2>Sources<\/h2><ul>([\s\S]*?)<\/ul>/) || [])[1] || '';
  return {
    summary: un((h.match(/<div class="pagehead">[\s\S]*?<\/h1><p>([\s\S]*?)<\/p>/) || [])[1] || p.description),
    sections,
    what_to_do: all((art.match(/<ul class="check">([\s\S]*?)<\/ul>/) || [])[1] || ''),
    sources: [...srcs.matchAll(/<a href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map(m => ({ title: un(m[2]), url: un(m[1]) })),
    related: (art.match(/<div class="ctas"><a class="btn" href="([^"]+)"/) || [])[1] || 'packages.html',
  };
}

function check(p) {
  if (!p.body) p.body = readBody(p);
  if (p.region && !REGIONS.includes(p.region)) throw new Error(`${p.file}: unknown region "${p.region}"`);
  if (p.image && !PHOTOS[p.image]) throw new Error(`${p.file}: unknown image "${p.image}"`);
  if (p.image && !fs.existsSync(path.join(ROOT, 'images', p.image + '.jpg'))) throw new Error(`${p.file}: images/${p.image}.jpg is missing`);
  if (p.package && !PACKAGE_GROUPS.includes(p.package)) throw new Error(`${p.file}: no package "${p.package}" in app.js`);
  return p;
}

// ---- Page shell: header and footer from packages.html (run scripts/apply-layout.js first) ----
const tpl = fs.readFileSync(path.join(ROOT, 'packages.html'), 'utf8');
const TOP = tpl.slice(0, tpl.indexOf('<main id="top">'));
const FOOT = tpl.slice(tpl.indexOf('</main>') + '</main>'.length);
function shell({ title, description, url, image, ld = [], inBlogDir }) {
  let h = TOP
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*/, `$1${esc(description)}`)
    .replace(/(<link rel="canonical" href=")[^"]*/, `$1${url}`)
    .replace(/(<meta property="og:title" content=")[^"]*/, `$1${esc(title)}`)
    .replace(/(<meta property="og:description" content=")[^"]*/, `$1${esc(description)}`)
    .replace(/(<meta property="og:url" content=")[^"]*/, `$1${url}`)
    .replace(/(<meta property="og:image" content=")[^"]*/, `$1${image || SITE + 'images/brand/og-default.jpg'}`)
    .replace(/<meta property="og:type" content="website">/, inBlogDir ? '<meta property="og:type" content="article">' : '$&')
    .replace(' aria-current="page"', '')
    .replace('<a href="blog.html">', '<a href="blog.html" aria-current="page">');
  if (inBlogDir) h = h.replace('<head>', '<head><base href="/">');
  return h.replace('</head>', ld.map(o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('\n') + '\n</head>');
}

// ---- Pieces shared by the listing and the articles ----
// A photo only when it shows the story's place; otherwise a plate with the place name (decorative).
const media = (p, o = {}) => p.image
  ? `<img src="images/${p.image}.jpg" alt="" width="800" height="450" ${o.eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`
  : plate(p);
const plate = (p, cls = '') => { const s = shortPlace(p), r = p.region && p.region !== s ? p.region : cat(p).label;
  return `<span class="jr-plate jr-plate--${cat(p).cls}${cls}" aria-hidden="true"><small>${esc(r)}</small><b>${esc(s)}</b></span>`; };
const kicker = p => `<p class="jr-kick"><span class="jr-cat jr-cat--${cat(p).cls}">${esc(p.category)}</span>${p.place ? `<span class="jr-place">${esc(p.place)}</span>` : ''}</p>`;
const when = p => p.dates ? `<p class="jr-when"><span class="sr-only">Dates: </span>${esc(p.dates)}</p>` : '';
const meta = p => `<p class="jr-meta"><time datetime="${p.date}">${shortDate(p.date)}</time><span>${minutes(p)} min read</span></p>`;
const card = (p, o = {}) => `<article class="jr-card${o.cls ? ' ' + o.cls : ''}"><div class="jr-media">${media(p, o)}</div><div class="jr-txt">${kicker(p)}<${o.tag || 'h3'} class="jr-title"><a href="${p.file}">${esc(p.title)}</a></${o.tag || 'h3'}>${o.dek === false ? '' : `<p class="jr-dek">${esc(p.description)}</p>`}${when(p)}${meta(p)}</div></article>`;
// Package cards are filled from the live catalogue by app.js; without script, a plain link to the package stays.
const pkgSlot = g => { const x = pkgFirst(g); return `<div class="jr-pkcard" data-jr-grp="${esc(g)}"><a class="jr-pkfall" href="${x ? pkgSlug(x) : 'packages.html'}">${esc(g)} packages from Hyderabad</a></div>`; };
const followLink = channel => channel || WA + encodeURIComponent('Hello Hyderabad Holidays Co., please add me to your travel updates.');

// ---- Article ----
function renderPost(p, all, o = {}) {
  const url = SITE + p.file, b = p.body, c = cat(p), i = all.indexOf(p);
  const ids = new Set(), id = h => { let s = slugify(h), k = s, n = 2; while (ids.has(k)) k = `${s}-${n++}`; ids.add(k); return k; };
  const secs = b.sections.map(s => ({ ...s, id: id(s.heading) }));
  const href = h => `${p.file}#${h}`; // pages in blog/ have <base href="/">, so in-page links carry the page's path
  const toc = [...secs.map(s => [s.id, s.heading]), ['what-to-do', 'What to do'], ['sources', b.sources.length ? 'How we checked this' : 'About this offer']];
  const photo = p.image && PHOTOS[p.image];
  const older = all[i + 1], newer = all[i - 1];
  const score = q => (p.package && q.package === p.package ? 4 : 0) + (p.region && q.region === p.region ? 2 : 0) + (q.category === p.category ? 1 : 0);
  const more = all.map((q, k) => ({ q, k, s: score(q) })).filter(x => x.q !== p).sort((a, b) => b.s - a.s || a.k - b.k).slice(0, 3).map(x => x.q);
  const where = p.place && p.region !== 'All India' ? p.place : '';
  const waText = `Hello Hyderabad Holidays Co., I read "${p.title}" on your blog and would like help planning a trip${where ? ' to ' + where : ''}.`;
  const share = `https://wa.me/?text=${encodeURIComponent(p.title + ' ' + url)}`;
  const ld = [
    { '@context': 'https://schema.org', '@type': p.category === 'Offers' ? 'Article' : 'NewsArticle', headline: p.title, description: p.description,
      datePublished: p.date, dateModified: p.modified || p.date, url, mainEntityOfPage: url, articleSection: p.category, wordCount: wordCount(p),
      image: [photo ? SITE + 'images/' + p.image + '.jpg' : SITE + 'images/brand/og-default.jpg'],
      ...(p.place ? { contentLocation: { '@type': 'Place', name: p.place } } : {}),
      author: { '@type': 'Organization', name: 'Hyderabad Holidays Co.', url: SITE },
      publisher: { '@type': 'Organization', name: 'Hyderabad Holidays Co.', logo: { '@type': 'ImageObject', url: SITE + 'logo.png' } } },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Home', SITE], ['Blog', SITE + 'blog.html'], [p.title, url]].map(([name, item], k) => ({ '@type': 'ListItem', position: k + 1, name, item })) },
  ];
  const title = p.title.length + 14 <= 70 ? `${p.title} | Hydholidays` : p.title;
  const aside = p.package
    ? `<p class="jr-kick">Go there with us</p><h2 class="jr-aside-h">${esc(p.package)} trips from Hyderabad</h2>${pkgSlot(p.package)}<a class="btn wa-go jr-aside-wa" href="${WA + encodeURIComponent(`Hello Hyderabad Holidays Co., I read "${p.title}" on your blog. Please send me details of your ${p.package} packages.`)}" target="_blank" rel="noopener">Ask about ${esc(p.package)} on WhatsApp</a>`
    : `<p class="jr-kick">Plan a trip</p><h2 class="jr-aside-h">Planning a trip around this?</h2><p>Tell us where and when you want to go, and we will send a written quote for hotels, transfers and sightseeing.</p><button type="button" class="btn" data-plan>Get a quote</button><a class="btn wa-go jr-aside-wa" href="${WA + encodeURIComponent(waText)}" target="_blank" rel="noopener">Ask on WhatsApp</a>${b.related ? `<a class="jr-arrow" href="${esc(b.related)}">${esc(pageTitle(b.related))}</a>` : ''}`;
  const pn = (q, label, cls) => q ? `<a class="jr-pn-${cls}" href="${q.file}"><span class="jr-pn-media">${media(q)}</span><span class="jr-pn-txt"><small>${label}</small><span>${esc(q.title)}</span></span></a>` : '<span></span>';

  const html = shell({ title, description: p.description, url, image: photo ? SITE + 'images/' + p.image + '.jpg' : '', ld, inBlogDir: true }) + `<main id="top" class="jr jr-post">
<article class="jr-article" aria-labelledby="jr-h1">
<div class="wrap jr-grid">
<div class="jr-ahead${photo ? '' : ' jr-ahead--plate'}">
  <div class="jr-ahead-txt">
  <nav class="crumb jr-crumb" aria-label="Breadcrumb"><a href="./">Home</a><span aria-hidden="true">/</span><a href="blog.html">Blog</a><span aria-hidden="true">/</span><a href="blog.html?c=${c.key}#stories">${esc(c.label)}</a><span aria-hidden="true">/</span><span aria-current="page">${esc(p.title)}</span></nav>
  ${kicker(p)}
  <h1 id="jr-h1">${esc(p.title)}</h1>
  <p class="jr-lede">${esc(b.summary)}</p>
  ${when(p)}
  <div class="jr-by">
    <p class="jr-byline"><span>By Hyderabad Holidays Co.</span><span>Published <time datetime="${p.date}">${longDate(p.date)}</time></span>${p.modified && p.modified !== p.date ? `<span>Updated <time datetime="${p.modified}">${longDate(p.modified)}</time></span>` : ''}<span>${minutes(p)} min read</span>${b.sources.length ? `<a href="${href('sources')}">${b.sources.length} source${b.sources.length > 1 ? 's' : ''}</a>` : ''}</p>
    <p class="jr-share"><span class="sr-only">Share this article: </span><a class="jr-sh" href="${share}" target="_blank" rel="noopener" data-jr-share="whatsapp">Share on WhatsApp</a><button type="button" class="jr-sh" data-jr-copy="${url}">Copy link</button><span class="jr-copied" role="status"></span></p>
  </div>
  </div>
  ${photo ? '' : plate(p, ' jr-plate--head')}
</div>
${photo ? `<figure class="jr-cover"><img src="images/${p.image}.jpg" alt="${esc(photo.alt)}" width="800" height="450" fetchpriority="high" decoding="async"><figcaption>${esc(photo.caption)}. <a href="credits.html">Photo credit</a></figcaption></figure>` : ''}
<nav class="jr-toc" aria-label="In this article"><details><summary>In this article</summary><ol>${toc.map(([h, t]) => `<li><a href="${href(h)}" data-jr-to="${h}">${esc(t)}</a></li>`).join('')}</ol></details></nav>
<div class="jr-body">
  ${p.glance && p.glance.length ? `<dl class="jr-glance">${p.glance.map(g => `<div><dt>${esc(g.label)}</dt><dd>${esc(g.value)}</dd></div>`).join('')}</dl>` : ''}
  ${secs.map(s => `<h2 id="${s.id}">${esc(s.heading)}</h2>${s.paragraphs.map(t => `<p>${esc(t)}</p>`).join('')}${s.bullets.length ? `<ul>${s.bullets.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}`).join('\n  ')}
  <section class="jr-todo" aria-labelledby="what-to-do"><h2 id="what-to-do">What to do</h2><ul class="check">${b.what_to_do.map(t => `<li>${esc(t)}</li>`).join('')}</ul></section>
  <aside class="jr-note" aria-label="Before you travel"><p><strong>Check before you go.</strong> Rules, prices and schedules change often. Check the latest with the official source, or with us, before you travel. This article is general information, not legal advice.</p></aside>
  <section class="jr-src" aria-labelledby="sources">${b.sources.length
    ? `<h2 id="sources">How we checked this</h2><p>We wrote this story from ${b.sources.length === 1 ? 'one source' : `${b.sources.length} sources`}, preferring official sources and established news outlets. Links open on the source's own website.</p><ol>${b.sources.map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener nofollow">${esc(s.title)}</a></li>`).join('')}</ol>`
    : `<h2 id="sources">About this offer</h2><p>This is our own offer. The price and dates come from our package, and your written quote is final.</p>`}</section>
  <div class="jr-end" data-jr-end></div>
</div>
<aside class="jr-aside" aria-label="Plan this trip">${aside}</aside>
</div>
</article>
<section class="jr-help" aria-labelledby="jr-help-h"><div class="wrap jr-help-in">
  <div><p class="jr-kick">Hyderabad Holidays Co. · KPHB, Hyderabad</p><h2 id="jr-help-h">Planning your next holiday?</h2><p>Let our travel team help you plan it, from hotels and transfers to the full trip. We reply within one working day.</p>
  <ul class="jr-contact"><li><span>Call or WhatsApp</span><a href="tel:+917075040406">+91 70750 40406</a></li><li><span>Email</span><a href="mailto:contact@hydholidays.com">contact@hydholidays.com</a></li><li><span>Website</span><a href="./">www.hydholidays.com</a></li></ul></div>
  <div class="jr-help-acts"><a class="btn wa-go" href="${WA + encodeURIComponent(waText)}" target="_blank" rel="noopener">WhatsApp us${where ? ' about ' + esc(where.split(',')[0]) : ''}</a><button type="button" class="btn light" data-plan>Get a quote</button><a class="jr-follow-link" href="${followLink(o.channel)}" target="_blank" rel="noopener">Get travel updates on WhatsApp</a></div>
</div></section>
<section class="jr-more" aria-labelledby="jr-more-h"><div class="wrap">
  <h2 id="jr-more-h">Continue exploring</h2>
  <div class="jr-more-grid">${more.map(q => card(q, { dek: false })).join('')}</div>
  <nav class="jr-pn" aria-label="Older and newer stories">${pn(older, 'Older story', 'old')}${pn(newer, 'Newer story', 'new')}</nav>
  <p class="jr-back"><a href="blog.html">All stories</a></p>
</div></section>
</main>` + FOOT;
  return html;
}

// ---- Listing ----
function renderIndex(all, o = {}) {
  const lead = all.find(p => p.featured) || all.find(p => p.image) || all[0];
  const side = all.filter(p => p !== lead).slice(0, 3);
  const cats = Object.entries(CATS).map(([name, c]) => [c, all.filter(p => p.category === name).length]).filter(([, n]) => n);
  const regions = REGIONS.map(r => ({ r, posts: all.filter(p => p.region === r) })).filter(x => x.posts.length);
  const pkgs = [...new Set(all.map(p => p.package).filter(Boolean))].slice(0, 3);
  const search = p => [p.title, p.description, p.place, p.region, p.topic, p.category].filter(Boolean).join(' ').toLowerCase();
  const newest = all[0] ? all[0].date : '';
  const ld = [
    { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Travel news and holiday ideas', url: SITE + 'blog.html',
      publisher: { '@type': 'Organization', name: 'Hyderabad Holidays Co.', url: SITE },
      mainEntity: { '@type': 'ItemList', itemListElement: all.map((p, k) => ({ '@type': 'ListItem', position: k + 1, url: SITE + p.file, name: p.title })) } },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Home', SITE], ['Blog', SITE + 'blog.html']].map(([name, item], k) => ({ '@type': 'ListItem', position: k + 1, name, item })) },
  ];
  const body = !all.length ? '<div class="wrap"><p class="notice">Our first story is on its way. Check back soon.</p></div>' : `
<section class="jr-front" aria-labelledby="jr-front-h"><div class="wrap">
  <h2 id="jr-front-h" class="sr-only">Featured stories</h2>
  <div class="jr-lead">${card(lead, { cls: 'jr-card--lead', eager: true })}<div class="jr-side">${side.map(p => card(p, { cls: 'jr-card--side', dek: false })).join('')}</div></div>
</div></section>
<section class="jr-all" id="stories" aria-labelledby="jr-all-h"><div class="wrap">
  <div class="jr-all-head"><h2 id="jr-all-h" tabindex="-1">All stories</h2>
  <div class="jr-tools">
    <div class="jr-cats" role="group" aria-label="Show stories by type"><button type="button" data-jr-c="" aria-pressed="true">All stories <span>${all.length}</span></button>${cats.map(([c, n]) => `<button type="button" data-jr-c="${c.key}" aria-pressed="false">${esc(c.label)} <span>${n}</span></button>`).join('')}</div>
    <div class="jr-find"><label class="sr-only" for="jr-q">Search stories by place or topic</label><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="jr-q" type="search" placeholder="Search a place or topic" autocomplete="off" enterkeyhint="search"></div>
  </div></div>
  <div class="jr-state"><p class="jr-status" id="jr-status" role="status"></p><button type="button" class="jr-region-chip" id="jr-region" hidden></button></div>
  <ol class="jr-list" id="jr-list" data-show="${SHOW}">${all.map(p => `<li data-jr-c="${cat(p).key}" data-jr-r="${regionKey(p.region)}" data-jr-s="${esc(search(p))}">${card(p, { cls: 'jr-card--row' })}</li>`).join('')}</ol>
  <div class="jr-empty" id="jr-empty" hidden><p class="jr-empty-h">No stories match that yet.</p><p>Try another place or topic, or see every story.</p><button type="button" class="btn ghost" data-jr-clear>Clear search and filters</button></div>
  <p class="jr-morewrap"><button type="button" class="btn ghost" id="jr-showmore" hidden>Show more stories</button></p>
</div></section>
${regions.length > 1 ? `<section class="jr-regions" aria-labelledby="jr-reg-h"><div class="wrap">
  <h2 id="jr-reg-h">Explore stories by region</h2><p class="jr-sub">Pick a region to see its stories.</p>
  <ul class="jr-tiles">${regions.map(({ r, posts }) => { const ph = posts.find(p => p.image);
    const places = [...new Set(posts.map(shortPlace))].slice(0, 3).join(' · ');
    return `<li><a class="jr-tile${ph ? '' : ' jr-tile--plain'}" href="blog.html?r=${regionKey(r)}#stories" data-jr-r="${regionKey(r)}">${ph ? `<img src="images/${ph.image}.jpg" alt="" width="800" height="450" loading="lazy" decoding="async">` : ''}<span class="jr-tile-txt"><b>${esc(r)}</b><small>${esc(places)} · ${posts.length} ${posts.length === 1 ? 'story' : 'stories'}</small></span></a></li>`; }).join('')}</ul>
</div></section>` : ''}
${pkgs.length ? `<section class="jr-pkgs" aria-labelledby="jr-pk-h"><div class="wrap jr-pkgs-in">
  <div class="jr-pkgs-txt"><p class="jr-kick">Inspired to travel?</p><h2 id="jr-pk-h">Trips to the places in these stories</h2><p>Starting prices from our current packages, per person. Your written quote is final.</p><a class="jr-arrow" href="packages.html">See all tour packages</a></div>
  <div class="jr-pkgs-cards">${pkgs.map(pkgSlot).join('')}</div>
</div></section>` : ''}`;
  const html = shell({ title: 'Travel News & Holiday Ideas | Hyderabad Holidays Co.', description: 'Travel advisories, festival dates and destination news for holidaymakers from Hyderabad, checked against official sources, with practical tips for each trip.', url: SITE + 'blog.html', ld })
    + `<main id="top" class="jr jr-index">
<div class="jr-mast"><div class="wrap">
  <nav class="crumb jr-crumb" aria-label="Breadcrumb"><a href="./">Home</a><span aria-hidden="true">/</span><span aria-current="page">Blog</span></nav>
  <p class="jr-kick">Travel news and holiday ideas from Hyderabad</p>
  <h1>Journeys worth taking</h1>
  <div class="jr-mast-foot"><p class="jr-lede">Destination news, travel advisories and festival dates, checked against official sources and explained for travellers from Hyderabad.</p>${newest ? `<p class="jr-count">${all.length} ${all.length === 1 ? 'story' : 'stories'} · updated <time datetime="${newest}">${longDate(newest)}</time></p>` : ''}</div>
</div></div>
${body}
<section class="jr-follow" aria-labelledby="jr-fo-h"><div class="wrap jr-follow-in">
  <div><h2 id="jr-fo-h">Your next adventure starts here</h2><p>Travel news, holiday ideas and our latest offers on WhatsApp, a few times a week. Or tell us where you want to go and we will plan it.</p></div>
  <div class="jr-follow-acts"><a class="btn wa-go" href="${followLink(o.channel)}" target="_blank" rel="noopener">Get updates on WhatsApp</a><button type="button" class="btn ghost" data-plan>Plan my trip</button></div>
</div></section>
</main>` + FOOT;
  return html;
}

// ---- Build ----
function rebuild(posts, o = {}) {
  posts.forEach(check);
  posts.sort((a, b) => b.date.localeCompare(a.date) || b.file.localeCompare(a.file));
  for (const p of posts) fs.writeFileSync(path.join(ROOT, p.file), renderPost(p, posts, o));
  fs.writeFileSync(path.join(ROOT, 'blog.html'), renderIndex(posts, o));
  fs.writeFileSync(POSTS_FILE, JSON.stringify(posts, null, 2) + '\n');
  if (!o.noSitemap) execFileSync(process.execPath, [path.join(__dirname, 'build-sitemap.js')], { stdio: 'inherit' });
  return posts;
}

module.exports = { rebuild, renderPost, renderIndex, REGIONS, PHOTOS, PACKAGE_GROUPS, CATS };

if (require.main === module) {
  const posts = fs.existsSync(POSTS_FILE) ? JSON.parse(fs.readFileSync(POSTS_FILE, 'utf8')) : [];
  rebuild(posts, { channel: process.env.WHATSAPP_CHANNEL_URL || '' });
  console.log(`Blog: ${posts.length} articles and blog.html rendered.`);
}
