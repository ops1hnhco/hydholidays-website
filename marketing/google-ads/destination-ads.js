// Builds destination-ads-upload.csv for Tools → Bulk actions → Uploads: one new responsive search ad
// each for the Kashmir, Himachal (Shimla Manali) and Kerala ad groups, landing on that destination's
// own package page instead of packages.html. Adds ads only; campaigns, ad groups and keywords stay as they are.
// Prices and inclusions come from the package pages; update both together.
//
//   node destination-ads.js     writes destination-ads-upload.csv, fails if any ad text is too long
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = 'https://www.hydholidays.com';
const CAMPAIGN = 'Search | Domestic packages';
const COMMON = ['Hotels & Breakfast Included', 'Private Cab Throughout', 'Customised to Your Dates',
  'Family & Honeymoon Trips', 'Add Flights from Hyderabad', 'Written Quote Before You Pay',
  'Travel Agent in KPHB', 'Get a Quote on WhatsApp'];
const KPHB = 'Based in KPHB, Kukatpally. Talk to a real person on call or WhatsApp, 7 days a week.';

const ADS = [
  { group: 'Kashmir', url: '/kashmir-tour-package.html', path: ['kashmir', 'from-hyderabad'],
    headlines: ['Kashmir Tour from Hyderabad', 'Kashmir 6N/7D from ₹16,900', 'Gulmarg, Pahalgam & Sonamarg',
      'Dal Lake Shikara Ride', 'Gulmarg Snow, Dec to Feb', 'Srinagar Houseboat Option', 'Kashmir Package from ₹16,900', ...COMMON],
    descriptions: ['Dal Lake shikara, Gulmarg and Pahalgam meadows, a Sonamarg day trip. From ₹16,900.',
      '6 nights in hotels with breakfast, airport transfers and sightseeing by private vehicle.',
      'Snow in Gulmarg Dec to Feb. Flights from Hyderabad quoted separately. Get a free quote.', KPHB] },
  { group: 'Himachal', url: '/himachal-tour-package.html', path: ['shimla-manali', 'from-hyderabad'],
    headlines: ['Shimla Manali from Hyderabad', 'Shimla Manali 6N/7D Package', 'Shimla Manali from ₹9,600',
      'Solang Valley & Atal Tunnel', 'Kufri, Mall Road & Sissu', 'Snow Trips, Dec to Feb', 'Himachal Tour from Hyderabad', ...COMMON],
    descriptions: ['Shimla, Kufri, Manali, Solang valley and the Atal Tunnel to Sissu. From ₹9,600 per person.',
      '6 nights in hotels with breakfast, Chandigarh pickup and sightseeing by private vehicle.',
      'Snow season Dec to Feb. Flights from Hyderabad quoted separately. Get a free quote.', KPHB] },
  { group: 'Kerala', url: '/kerala-tour-package.html', path: ['kerala', 'from-hyderabad'],
    headlines: ['Kerala Tour from Hyderabad', 'Kerala 5N/6D from ₹15,400', 'Munnar, Thekkady & Alleppey',
      'Alleppey Houseboat Night', 'Munnar Tea Gardens', 'Best Season: Sept to March', 'Kerala Package from ₹15,400', ...COMMON],
    descriptions: ['Munnar tea gardens, Thekkady spices and a night on an Alleppey houseboat. From ₹15,400.',
      '5 nights with breakfast, Kochi airport transfers and sightseeing by private vehicle.',
      'Best season Sept to March. Flights from Hyderabad quoted separately. Get a free quote.', KPHB] },
];

const HEADER = ['Campaign', 'Ad Group', 'Status', 'Ad type', 'Final URL', 'Path 1', 'Path 2',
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
const rows = ADS.map(ad => [CAMPAIGN, ad.group, 'Enabled', 'Responsive search ad', SITE + ad.url, ...ad.path,
  ...Array.from({ length: 15 }, (_, i) => ad.headlines[i] ?? ''), ...ad.descriptions]);
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), 'destination-ads-upload.csv');
fs.writeFileSync(out, '﻿' + [HEADER, ...rows].map(r => r.map(cell).join(',')).join('\n') + '\n');
console.log(`Wrote ${out}: ${rows.length} ads`);
