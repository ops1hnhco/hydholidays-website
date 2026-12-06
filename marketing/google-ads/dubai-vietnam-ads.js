// Turns the Dubai and Vietnam ad groups back on (both packages are on the site again) and gives each a new
// responsive search ad landing on its own package page. Writes two files for Tools → Bulk actions → Uploads:
//   dubai-vietnam-ads-upload.csv      the two new ads (upload this first)
//   dubai-vietnam-enable-upload.csv   sets both ad groups to Enabled (upload second)
// The ads from google-ads-upload.csv in these groups are out of date (Vietnam "7N/8D", Dubai "Burj Khalifa"):
// pause them by hand in Google Ads. Prices and inclusions come from the package pages; update both together.
//
//   node dubai-vietnam-ads.js     writes both CSVs, fails if any ad text is too long
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = 'https://www.hydholidays.com';
const CAMPAIGN = 'Search | International packages';
const COMMON = ['Customised to Your Dates', 'Family & Honeymoon Trips', 'Written Quote Before You Pay',
  'Travel Agent in KPHB', 'Get a Quote on WhatsApp'];
const KPHB = 'Based in KPHB, Kukatpally. Talk to a real person on call or WhatsApp, 7 days a week.';

const ADS = [
  { group: 'Dubai', url: '/dubai-tour-package.html', path: ['dubai', 'from-hyderabad'],
    headlines: ['Dubai Tour from Hyderabad', 'Dubai 5N/6D from ₹35,000', 'Dubai & Abu Dhabi 5N/6D',
      'Desert Safari & BBQ Dinner', 'Dhow Cruise Dinner', 'Abu Dhabi Day Trip', 'Miracle Garden Tickets',
      '3-Star Hotel & Breakfast', 'Private Airport Transfers', 'Add Flights from Hyderabad', ...COMMON],
    descriptions: ['Dhow cruise dinner, desert safari, Dubai Mall and an Abu Dhabi day trip. From ₹35,000.',
      '5 nights in a 3-star hotel with breakfast, airport transfers and guided tours in Dubai.',
      'Per person, twin sharing. Flights from Hyderabad quoted separately. Get a free quote.', KPHB] },
  { group: 'Vietnam', url: '/vietnam-tour-package.html', path: ['vietnam', 'from-hyderabad'],
    headlines: ['Vietnam Tour from Hyderabad', 'Vietnam 8N/9D from ₹32,000', 'Hanoi to Ho Chi Minh City',
      'Ha Long Bay Day Cruise', 'Hoi An & Golden Bridge', 'Phu Quoc Island Hopping', 'Ba Na Hills Cable Car',
      'Hotels & Breakfast Included', 'Group of 4 from ₹32,000', 'Add Flights from Hyderabad', ...COMMON],
    descriptions: ['Hanoi, a Ha Long Bay cruise, Hoi An, Ba Na Hills, Phu Quoc and Ho Chi Minh City.',
      '8 nights with breakfast, transfers and guided tours. ₹32,000 per adult for 4 together.',
      'Smaller groups pay more per person. Flights quoted separately. Get a free written quote.', KPHB] },
];

const ADS_HEADER = ['Campaign', 'Ad Group', 'Status', 'Ad type', 'Final URL', 'Path 1', 'Path 2',
  ...Array.from({ length: 15 }, (_, i) => `Headline ${i + 1}`), ...Array.from({ length: 4 }, (_, i) => `Description ${i + 1}`)];

const errors = [];
const check = (group, kind, list, max, count) => {
  if (list.length > count) errors.push(`${group}: ${list.length} ${kind}s (max ${count})`);
  if (new Set(list).size !== list.length) errors.push(`${group}: duplicate ${kind}`);
  for (const t of list) if (t.length > max) errors.push(`${group}: ${kind} "${t}" is ${t.length} chars (max ${max})`);
};
for (const ad of ADS) {
  check(ad.group, 'headline', ad.headlines, 30, 15);
  check(ad.group, 'description', ad.descriptions, 90, 4);
  for (const p of ad.path) if (p.length > 15) errors.push(`${ad.group}: path "${p}" over 15 chars`);
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }

const cell = v => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
const write = (name, rows) => {
  const out = path.join(path.dirname(fileURLToPath(import.meta.url)), name);
  fs.writeFileSync(out, '﻿' + rows.map(r => r.map(cell).join(',')).join('\n') + '\n');
  console.log(`Wrote ${out}: ${rows.length - 1} rows`);
};
write('dubai-vietnam-ads-upload.csv', [ADS_HEADER, ...ADS.map(ad => [CAMPAIGN, ad.group, 'Enabled', 'Responsive search ad',
  SITE + ad.url, ...ad.path, ...Array.from({ length: 15 }, (_, i) => ad.headlines[i] ?? ''), ...ad.descriptions])]);
// Same columns as campaign-fixes-upload.csv, which paused these two ad groups.
write('dubai-vietnam-enable-upload.csv', [['Campaign', 'Ad Group', 'Status'], ...ADS.map(ad => [CAMPAIGN, ad.group, 'Enabled'])]);
