// Run by the Amplify build (amplify.yml) after the site is copied to site/. Adds a content hash to the CSS and
// JavaScript links in every page (style.css → style.css?v=1a2b3c4d), so browsers can keep these files for a year
// (customHttp.yml) and still get a new copy as soon as the file changes.
//   node scripts/fingerprint.js site
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const dir = path.resolve(process.argv[2] || 'site');
const ASSETS = fs.readdirSync(dir).filter(f => /\.(css|js)$/.test(f));
const ver = Object.fromEntries(ASSETS.map(f => [f, crypto.createHash('sha1').update(fs.readFileSync(path.join(dir, f))).digest('hex').slice(0, 10)]));
const pages = [];
const walk = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => { const p = path.join(d, e.name);
  if (e.isDirectory()) walk(p); else if (e.name.endsWith('.html')) pages.push(p); });
walk(dir);

const ref = new RegExp(`((?:href|src)=")(/?)(${ASSETS.map(f => f.replace(/\./g, '\\.')).join('|')})(?:\\?v=[0-9a-f]+)?"`, 'g');
let n = 0;
for (const p of pages) {
  const s = fs.readFileSync(p, 'utf8');
  const t = s.replace(ref, (m, attr, slash, f) => `${attr}${slash}${f}?v=${ver[f]}"`);
  if (t !== s) { fs.writeFileSync(p, t); n++; }
  // A page linking a CSS or JS file without the hash would keep a stale copy for a year: stop the build.
  const left = t.match(/(?:href|src)="\/?[\w-]+\.(?:css|js)"/g);
  if (left) throw new Error(`${path.relative(dir, p)} links ${left.join(', ')} without a version hash`);
}
console.log(`Fingerprinted ${ASSETS.join(', ')} in ${n} pages.`);
