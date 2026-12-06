// Builds category-ads-upload.csv for Tools → Bulk actions → Uploads: one "packages starting at ₹…" responsive
// search ad per ad group in the Domestic and International campaigns, plus one local travel-agent ad,
// all landing on packages.html.
// Starting prices are the lowest per-person prices on the package pages; update both together.
//
//   node category-ads.js [campaign filter]     writes category-ads-upload.csv, fails if any ad text is too long
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = 'https://www.hydholidays.com';
const COMMON = ['Customised to Your Dates', 'Family & Honeymoon Trips', 'Travel Agent in KPHB',
  'Get a Quote on WhatsApp', 'Written Quote Before You Pay'];
const KPHB = 'Based in KPHB, Kukatpally. Talk to a real person on call or WhatsApp, 7 days a week.';
const TERMS = 'Per person on twin sharing. Flights from Hyderabad quoted separately. Get a free quote.';

const DOMESTIC = {
  campaign: 'Search | Domestic packages', path: ['packages', 'india'],
  headlines: ['Domestic Packages from ₹7,055', 'India Tours from Hyderabad', 'Holiday Packages from ₹7,055',
    'Shimla Manali from ₹9,600', 'Goa 4N/5D from ₹10,160', 'Kerala 5N/6D from ₹15,725', 'Kashmir 6N/7D from ₹16,900',
    'Hotels & Breakfast Included', 'Airport Transfers Included', 'Andaman Trips from Hyderabad', ...COMMON],
  descriptions: ['Domestic holiday packages from Hyderabad, starting at ₹7,055 per person.',
    'Shimla Manali, Goa, Kerala, Kashmir, Andaman: hotels, breakfast and sightseeing arranged.', TERMS, KPHB],
};
const INTERNATIONAL = {
  campaign: 'Search | International packages', path: ['packages', 'international'],
  headlines: ['Intl. Packages from ₹15,000', 'Foreign Tours from Hyderabad', 'Holiday Abroad from ₹15,000',
    'Thailand 5N/6D from ₹15,900', 'Bali Pool Villa from ₹33,499', 'Bali Honeymoon Pool Villa', 'Thailand & Bali Holidays',
    'Hotels & Breakfast Included', 'Airport Transfers Included', 'Singapore 4N/5D from ₹47,499', ...COMMON],
  descriptions: ['International holiday packages from Hyderabad, starting at ₹15,000 per person.',
    'Thailand, Bali and Singapore: hotels, breakfast and sightseeing arranged.', TERMS, KPHB],
};

// Lands on packages.html, not the home page: the home page's visa content got the last travel-agent ad disapproved.
const TRAVEL_AGENT = {
  campaign: 'Search | Travel agent Hyderabad', path: ['travel-agent', 'kphb'],
  headlines: ['Travel Agent in KPHB', 'Travel Agents in Hyderabad', 'Tours & Travels in Kukatpally',
    'Travel Agency Near KPHB', 'Holiday Packages from ₹7,055', 'Domestic Trips from ₹7,055', 'Foreign Trips from ₹15,000',
    'Flights & Hotels Booked', 'Visit Our Kukatpally Office', 'Talk to a Real Person', 'Open 7 Days a Week',
    'Customised to Your Dates', 'Family & Honeymoon Trips', 'Get a Quote on WhatsApp', 'Written Quote Before You Pay'],
  descriptions: ['Your local travel agent in KPHB, Kukatpally: holiday packages, flights and hotels.',
    'Domestic packages from ₹7,055 and international from ₹15,000 per person. Free quote.',
    'Hotels, breakfast, transfers and sightseeing arranged. Every trip built around your dates.',
    'Visit us near MedPlus, KPHB 6th Phase, or talk to us on call or WhatsApp, 7 days a week.'],
};

// Every ad group in the campaign gets the same ad, so whichever keyword matches, the ad leads with the category price.
const ADS = [
  ...['Kerala', 'Kashmir', 'Goa', 'Andaman', 'Himachal', 'General domestic'].map(group => ({ ...DOMESTIC, group })),
  // Dubai and Vietnam ad groups are paused: those packages were taken off the site on 20 Nov 2026.
  ...['Thailand', 'Bali', 'General international'].map(group => ({ ...INTERNATIONAL, group })),
  { ...TRAVEL_AGENT, group: 'Travel agent' },
];

const HEADER = ['Campaign', 'Ad Group', 'Status', 'Ad type', 'Final URL', 'Path 1', 'Path 2',
  ...Array.from({ length: 15 }, (_, i) => `Headline ${i + 1}`), ...Array.from({ length: 4 }, (_, i) => `Description ${i + 1}`)];

const errors = [];
const check = (name, kind, list, max, count) => {
  if (list.length > count) errors.push(`${name}: ${list.length} ${kind}s (max ${count})`);
  if (new Set(list).size !== list.length) errors.push(`${name}: duplicate ${kind}`);
  for (const t of list) if (t.length > max) errors.push(`${name}: ${kind} "${t}" is ${t.length} chars (max ${max})`);
};
for (const [name, ad] of [['Domestic', DOMESTIC], ['International', INTERNATIONAL], ['Travel agent', TRAVEL_AGENT]]) {
  check(name, 'headline', ad.headlines, 30, 15);
  check(name, 'description', ad.descriptions, 90, 4);
  for (const p of ad.path) if (p.length > 15) errors.push(`${name}: path "${p}" over 15 chars`);
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }

const cell = v => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
// Optional argument: only write ads whose campaign name contains it, e.g. `node category-ads.js International`.
const only = process.argv[2];
const rows = ADS.filter(ad => !only || ad.campaign.includes(only)).map(ad => [ad.campaign, ad.group, 'Enabled', 'Responsive search ad', SITE + '/packages.html', ...ad.path,
  ...Array.from({ length: 15 }, (_, i) => ad.headlines[i] ?? ''), ...ad.descriptions]);
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), 'category-ads-upload.csv');
fs.writeFileSync(out, '﻿' + [HEADER, ...rows].map(r => r.map(cell).join(',')).join('\n') + '\n');
console.log(`Wrote ${out}: ${rows.length} ads`);
