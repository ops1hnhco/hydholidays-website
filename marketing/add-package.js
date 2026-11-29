// Adds an approved supplier offer to the website's package list (the P list in app.js), with its own
// package page, instead of writing a blog article about it. Run by .github/workflows/add-package.yml,
// which the Travel Offers tool starts ("Post to website") with the offer as the OFFER environment
// variable (JSON, see offer.js). The workflow then commits the changes, which publishes the site.
//   OFFER='{"kind":"domestic package",...}' node add-package.js [--dry-run]
// Claude writes the card and page copy (short name, tags, day-by-day outline, intro, best time) from the
// offer; prices, dates and inclusions are used exactly as given. Posting the same offer again (same page
// name) replaces it. The page copy lives in scripts/package-offers.json; scripts/build-package-pages.js
// builds the page.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { z } from 'zod';
import { NOT_OFFERED_NOTE, readOffer } from './offer.js';

const env = (k, d) => (process.env[k] || d);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..');
const APP = path.join(ROOT, 'app.js');
const OFFERS_FILE = path.join(ROOT, 'scripts', 'package-offers.json');
const MODEL = env('CLAUDE_MODEL', 'claude-sonnet-5-5');
const DRY_RUN = process.argv.includes('--dry-run');
// same check as scripts/build-package-pages.js: the site never mentions these services
const OFF = /\b(e-?visas?|visas?|flights?|insurance|airfares?|airlines?|schengen)\b/i;
const GRADIENTS = ['linear-gradient(160deg,#5b8db8,#203a55)', 'linear-gradient(160deg,#4f9a6b,#1d4a35)',
  'linear-gradient(160deg,#e08a4c,#7a3a18)', 'linear-gradient(160deg,#c3478a,#55173b)',
  'linear-gradient(160deg,#3ca39b,#14504d)', 'linear-gradient(160deg,#7a5c9e,#2e1f45)'];

const Copy = z.object({
  name: z.string().describe('Short package name for the card, 1-4 words, e.g. "Kashmir Winter Special" or "Bali Honeymoon". No price, no duration.'),
  slug: z.string().describe('Page name: lowercase words joined by hyphens, from the destination, e.g. "kashmir-winter-special". Without "-tour-package".'),
  code: z.string().describe('3-letter IATA code of the city where the trip starts, e.g. SXR for Srinagar (shown on the card)'),
  nights: z.number().int().describe('Number of nights, taken from the offer\'s duration'),
  tags: z.array(z.string()).describe('3-5 short highlights for the card, 1-4 words each, e.g. "Houseboat stay"'),
  itinerary: z.array(z.string()).describe('One short line per day (nights + 1 lines): an outline of the route that fits the destination, duration and inclusions'),
  page_title: z.string().describe('Page heading, e.g. "Kashmir winter tour package from Hyderabad"'),
  intro: z.string().describe('1-2 sentences describing the trip for the top of the page, from the offer only'),
  best: z.string().describe('One sentence: the best time of year to visit the destination'),
});

const SYSTEM = `You turn an approved holiday package offer into the listing for the Hyderabad Holidays Co. website (a travel agency in Hyderabad, India). Write plain, accurate British English for Indian travellers. Use only what the offer says for prices, dates, hotels and inclusions; the day-by-day lines are an outline of a sensible route for the destination and duration, so keep them general (no times, hotel names or prices). Never mention suppliers or other agencies.${NOT_OFFERED_NOTE}`;

async function writeCopy(client, o) {
  const res = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 4000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'low', format: betaZodOutputFormat(Copy) },
    system: SYSTEM,
    messages: [{ role: 'user', content: `Offer (JSON):\n${JSON.stringify(o, null, 2)}` }],
  });
  if (!res.parsed_output) throw new Error(`Claude returned no listing (stop reason: ${res.stop_reason})`);
  return res.parsed_output;
}

// 24999 -> "24,999"; 124999 -> "1,24,999" (Indian grouping, as on the rest of the site)
const inr = n => Math.round(n).toLocaleString('en-IN');
const clean = s => String(s).replace(/[\[\]`;]/g, ' ').replace(/\s+/g, ' ').trim();
const allowed = list => (list || []).map(clean).filter(s => s && !OFF.test(s));

const offer = readOffer(env('OFFER'));
if (!offer) throw new Error('Set OFFER to the approved offer (JSON)');
if (!offer.price) throw new Error('A package on the website needs a price (our price in rupees)');
// Package cards and pages say "per person", so only a per-person price can go on the site as it is.
if (offer.price_basis && !/\bper (person|adult|pax|head)\b|\bpp\b/i.test(offer.price_basis)) {
  throw new Error(`The offer's price is ${offer.price_basis}, but the website shows prices per person. Change it to a per-person price and post it again.`);
}

const app = fs.readFileSync(APP, 'utf8');
const listMatch = app.match(/const P=(\[[\s\S]*?\]);/);
if (!listMatch) throw new Error('Could not find the package list (const P=[...]) in app.js');
const P = Function('return ' + listMatch[1])();
const extras = fs.existsSync(OFFERS_FILE) ? JSON.parse(fs.readFileSync(OFFERS_FILE, 'utf8')) : {};

const c = await writeCopy(new Anthropic(), offer);
const nights = c.nights > 0 ? c.nights : parseInt(offer.duration, 10);
if (!(nights > 0)) throw new Error(`Could not tell the number of nights from the duration "${offer.duration}"`);

let slug = clean(c.slug).toLowerCase().replace(/-tour-package$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
let name = clean(c.name);
// a hand-made package with the same name or page is never replaced; an earlier offer with the same page is
const taken = x => !extras[x.n] && (x.n.toLowerCase() === name.toLowerCase() || (x.s || x.n.toLowerCase()) === slug);
if (P.some(taken)) { name += ' Offer'; slug += '-offer'; }
const previous = P.find(x => extras[x.n] && ((x.s || x.n.toLowerCase()) === slug || x.n.toLowerCase() === name.toLowerCase()));

const entry = {
  r: offer.kind === 'domestic package' ? 'in' : 'intl', n: name, s: slug, img: false,
  c: clean(c.code).toUpperCase().slice(0, 3), d: `${nights}N/${nights + 1}D`, p: inr(offer.price),
  t: allowed(c.tags).slice(0, 5),
  g: GRADIENTS[[...slug].reduce((a, ch) => a + ch.charCodeAt(0), 0) % GRADIENTS.length],
  i: allowed(c.itinerary),
};
if (entry.i.length < 2) throw new Error('The day-by-day outline came back empty');

const dates = [offer.travel_dates && `Travel ${offer.travel_dates}`, offer.valid_until && `book by ${offer.valid_until}`]
  .filter(Boolean).join(', ');
const extra = {
  title: clean(c.page_title), intro: clean(c.intro), best: clean(c.best), indicative: true,
  dates: (dates ? dates + '. ' : '') + 'Prices and availability can change until booked; we confirm both with your quote.',
  ...(allowed(offer.inclusions).length && { incl: allowed(offer.inclusions) }),
  ...(allowed(offer.exclusions).length && { excl: allowed(offer.exclusions) }),
  offer: { added: new Date().toISOString().slice(0, 10), valid_until: offer.valid_until || '' },
};
if (OFF.test(`${extra.title} ${extra.intro} ${extra.best} ${entry.t.join(' ')}`)) {
  throw new Error('The written copy mentions a service we don\'t offer (visas, flights or insurance); run it again');
}

console.log('Package card:', JSON.stringify(entry, null, 2));
console.log('Page copy:', JSON.stringify(extra, null, 2));
if (DRY_RUN) {
  console.log(`Dry run: ${slug}-tour-package.html was not added.`);
  process.exit(0);
}

// newest offer goes first in the list; an update replaces the old card in place
const line = `   ${JSON.stringify(entry)},`;
let list = listMatch[1];
if (previous) {
  const at = list.indexOf(`"n":${JSON.stringify(previous.n)}`);
  const start = list.lastIndexOf('\n', at) + 1, end = list.indexOf('\n', at);
  list = list.slice(0, start) + line + list.slice(end);
  delete extras[previous.n];
} else {
  list = list.replace(/^\[\n?/, `[\n${line}\n`);
}
fs.writeFileSync(APP, app.replace(listMatch[1], () => list));
extras[name] = extra;
fs.writeFileSync(OFFERS_FILE, JSON.stringify(extras, null, 2) + '\n');
execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'build-package-pages.js')], { stdio: 'inherit' });
console.log(`${previous ? 'Updated' : 'Added'} ${name}: ${slug}-tour-package.html`);
