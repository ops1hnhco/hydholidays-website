// Prints the "Rewrites and redirects" rules for the Amplify console (Hosting > Rewrites and redirects >
// Manage redirects > Open text editor), and saves them to scripts/amplify-rules.json:
//   - each retired page (scripts/retired-pages.js) → its replacement, as a permanent 301 redirect
//   - folder-style addresses of real pages (/packages/ → /packages.html)
//   - anything else that doesn't exist → the branded 404 page, with a real 404 status
// Re-run and paste again when retired-pages.js changes. The redirect pages that the build writes stay as a fallback.
//   node scripts/amplify-rules.js
const fs = require('fs'), path = require('path');
const { TO } = require('./retired-pages');
const root = path.join(__dirname, '..');

const rules = [];
for (const [to, old] of Object.entries(TO)) for (const f of old) {
  if (fs.existsSync(path.join(root, f))) continue; // a real page again: no redirect
  rules.push({ source: '/' + f, target: '/' + to, status: '301', condition: null });
}
for (const f of ['packages', 'contact', 'about', 'blog', 'hotels', 'faq', 'pricing'])
  rules.push({ source: `/${f}/`, target: `/${f}.html`, status: '301', condition: null });
// Amplify's "404 (Rewrite)": the 404 page with a real 404 status, only for addresses with no file. Must be last.
rules.push({ source: '/<*>', target: '/404.html', status: '404', condition: null });

const json = JSON.stringify(rules, null, 2);
fs.writeFileSync(path.join(__dirname, 'amplify-rules.json'), json + '\n');
console.log(json);
