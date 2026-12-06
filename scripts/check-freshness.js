// Price and offer freshness (audit T5.5): reads the "Departures" and "Validity" lines on the built package pages
// and fails when a page shows a departure that has already started or a validity date that has passed, so no
// expired dates or prices stay on the site. Run weekly by .github/workflows/monitor.yml, or by hand:
//   node scripts/check-freshness.js            (exit code 1 when something is out of date)
// Fix a finding in scripts/build-package-pages.js (EXTRA: dates) or with the supplier's new dates, then rebuild.
// Supplier offers with a book-by date (u in app.js) are already taken down nightly by the Add package job.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const SOON = 14; // days: warn when the last listed date is this close
const MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
const today = new Date(new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10)); // India date, midnight UTC
const gh = !!process.env.GITHUB_ACTIONS;
const say = (level, file, msg) => console.log(gh ? `::${level} file=${file}::${msg}` : `${level.toUpperCase()} ${file}: ${msg}`);

let errors = 0, warnings = 0, checked = 0;
for (const file of fs.readdirSync(root).filter(f => f.endsWith('-tour-package.html')).sort()) {
  const html = fs.readFileSync(path.join(root, file), 'utf8');
  const m = /<li><b>(Departures|Validity):<\/b>([^<]*)<\/li>/.exec(html);
  if (!m) continue;
  // "16–23 Dec 2026", "4–10 Dec 2026", "Valid until 31 March 2027": the first day of each date or range
  const dates = [...m[2].matchAll(/(\d{1,2})(?:\s*[–-]\s*\d{1,2})?\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+(\d{4})/g)]
    .map(d => ({ text: d[0], date: new Date(Date.UTC(+d[3], MONTHS[d[2].toLowerCase()], +d[1])) }));
  if (!dates.length) continue; // "any date you choose" or weekly departures
  checked++;
  const days = d => Math.round((d.date - today) / 864e5);
  if (m[1] === 'Validity') {
    const last = dates[dates.length - 1];
    if (days(last) < 0) { errors++; say('error', file, `prices were valid until ${last.text}; update them or take the package down`); }
    else if (days(last) <= SOON) { warnings++; say('warning', file, `prices are valid only until ${last.text} (${days(last)} days)`); }
    continue;
  }
  const past = dates.filter(d => days(d) < 0), next = dates.filter(d => days(d) >= 0).sort((a, b) => a.date - b.date);
  const latest = next[next.length - 1];
  if (past.length) { errors++; say('error', file, `shows departures that have already left: ${past.map(d => d.text).join(', ')}${next.length ? '' : ' (no future departure is listed)'}`); }
  else if (latest && days(latest) <= SOON) { warnings++; say('warning', file, `the latest listed departure is ${latest.text}; add the next dates`); }
}
console.log(`Freshness: ${checked} package pages with dates, ${errors} out of date, ${warnings} warnings.`);
process.exit(errors ? 1 : 0);
