// Rewrites sitemap.xml from the pages on disk: top-level pages (except the legal ones) and blog posts.
// Run by build-package-pages.js and by the daily blog job (marketing/blog.js).
//   node scripts/build-sitemap.js
// lastmod is the day a page's content last changed. scripts/lastmod.json keeps a hash and that date for each page,
// so rebuilding unchanged pages keeps their date. Commit it together with sitemap.xml.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.join(__dirname, '..');
const SITE = 'https://www.hydholidays.com/';
const skip = /^(404|credits|disclaimer|privacy|terms|refund|shipping)\.html$/;
const today = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10); // India date
const dbFile = path.join(__dirname, 'lastmod.json');
const sitemapFile = path.join(root, 'sitemap.xml');

const pages = fs.readdirSync(root).filter(f => f.endsWith('.html') && !skip.test(f))
  .sort((a, b) => (b === 'index.html') - (a === 'index.html') || a.localeCompare(b));
const blogDir = path.join(root, 'blog');
const posts = fs.existsSync(blogDir) ? fs.readdirSync(blogDir).filter(f => f.endsWith('.html')).sort().reverse().map(f => 'blog/' + f) : [];

const db = fs.existsSync(dbFile) ? JSON.parse(fs.readFileSync(dbFile, 'utf8')) : {};
// First run: start from the dates already in the sitemap (or a post's publish date) rather than today.
const old = {};
if (!Object.keys(db).length && fs.existsSync(sitemapFile))
  for (const m of fs.readFileSync(sitemapFile, 'utf8').matchAll(/<loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod>/g)) old[m[1] === SITE ? 'index.html' : m[1].slice(SITE.length)] = m[2];
// Line endings differ between Windows checkouts and the build servers; they are not a content change.
// A blog post counts only its article: the "Continue exploring" and older/newer links under it change whenever
// a new story is published (scripts/build-blog.js), which is not a change to the post itself.
const content = f => { const t = fs.readFileSync(path.join(root, f), 'utf8').replace(/\r/g, '');
  const a = f.startsWith('blog/') && /<article class="jr-article"[\s\S]*?<\/article>/.exec(t); return a ? a[0] : t; };
const hash = f => crypto.createHash('sha1').update(content(f)).digest('hex').slice(0, 16);

const next = {};
const urls = [...pages, ...posts].map(f => {
  const h = hash(f), prev = db[f], posted = (/^blog\/(\d{4}-\d\d-\d\d)-/.exec(f) || [])[1];
  const date = prev && prev.hash === h ? prev.date : prev ? today : (posted || old[f] || today);
  next[f] = { hash: h, date };
  return `  <url><loc>${f === 'index.html' ? SITE : SITE + f}</loc><lastmod>${date}</lastmod></url>`;
});
fs.writeFileSync(dbFile, JSON.stringify(next, null, 1) + '\n');
fs.writeFileSync(sitemapFile, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
console.log(`Sitemap: ${urls.length} URLs (${posts.length} blog posts).`);
