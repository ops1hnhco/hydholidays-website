// Shows what the agent will post about next: node calendar.js [days]   (no keys needed, posts nothing)
// Worldwide posts follow worldwide.js; the two package posts take turns as in packages.js.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { nextPackages } from './packages.js';
import { FORMATS, istDate, worldCalendar } from './worldwide.js';

const file = process.env.HISTORY_FILE || path.join(path.dirname(fileURLToPath(import.meta.url)), '.state', 'history.json');
let history = [];
try { history = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { console.error('No post history here, so this is the calendar for a fresh start.'); }
const days = Math.min(366, Math.max(1, +process.argv[2] || 30)), from = new Date(), list = [...history];
console.log('| Date | Worldwide | Theme | Format | Music | International package | Domestic package |\n|---|---|---|---|---|---|---|');
for (const [i, w] of worldCalendar(history, from, days).entries()) {
  const day = new Date(from.getTime() + i * 86400e3);
  const [intl, home] = ['international package', 'domestic package'].map(kind => {
    const p = nextPackages(list, kind, day)[0];
    if (p) list.push({ date: istDate(day), package: p.page });
    return p?.name || '-';
  });
  console.log(`| ${w.date} | ${w.country} | ${w.theme} | ${FORMATS[w.format].name} | ${w.mood} | ${intl} | ${home} |`);
}
