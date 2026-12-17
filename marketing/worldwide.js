// Posts about the whole world, not only our packages. Each one is a country, a theme ("Wildlife") and a
// format ("Top 5 places"); the researcher then finds a destination that fits and confirms the facts from
// current sources. What comes next is worked out from the post history alone, so every country gets a turn
// before any gets a second one, and neighbouring posts differ in continent, theme, format and music.

export const WORLD_KIND = 'world destination';

// Left out: places under broad official "do not travel" warnings when this was written (December 2026), and
// those Indian travellers cannot normally visit. The researcher also checks the current advice for every post.
export const REGIONS = {
  'East and Southeast Asia': 'Japan, South Korea, China, Taiwan, Mongolia, Thailand, Vietnam, Cambodia, Laos, Malaysia, Singapore, Indonesia, Philippines, Brunei, Timor-Leste',
  'South and Central Asia': 'India, Nepal, Bhutan, Sri Lanka, Maldives, Kazakhstan, Uzbekistan, Kyrgyzstan, Tajikistan',
  'Middle East and Caucasus': 'United Arab Emirates, Oman, Qatar, Bahrain, Saudi Arabia, Jordan, Turkey, Georgia, Armenia, Azerbaijan',
  'Western and Northern Europe': 'France, Germany, Switzerland, Austria, Netherlands, Belgium, Luxembourg, United Kingdom, Ireland, Iceland, Norway, Sweden, Denmark, Finland',
  'Southern Europe': 'Italy, Spain, Portugal, Greece, Malta, Cyprus, Croatia, Slovenia, Montenegro, Albania, North Macedonia, Bosnia and Herzegovina',
  'Central and Eastern Europe': 'Czechia, Hungary, Poland, Slovakia, Romania, Bulgaria, Serbia, Estonia, Latvia, Lithuania',
  'Africa and the Indian Ocean': 'Kenya, Tanzania, Uganda, Rwanda, South Africa, Namibia, Botswana, Zimbabwe, Zambia, Madagascar, Mauritius, Seychelles, Egypt, Morocco, Tunisia, Ghana, Senegal, Cape Verde',
  'North and Central America': 'United States, Canada, Mexico, Costa Rica, Panama, Guatemala, Belize',
  'Caribbean': 'Jamaica, Bahamas, Barbados, Dominican Republic, Saint Lucia, Antigua and Barbuda, Grenada, Aruba, Curaçao',
  'South America': 'Peru, Brazil, Argentina, Chile, Bolivia, Ecuador, Colombia, Uruguay',
  'Australia and Oceania': 'Australia, New Zealand, Fiji, Samoa, Tonga, Vanuatu, French Polynesia, Cook Islands',
  'Antarctica': 'Antarctica',
};
export const COUNTRIES = Object.entries(REGIONS).flatMap(([region, list]) => list.split(', ').map(country => ({ country, region })));

// theme: [what to look for, moods its music may have]
export const THEMES = {
  Honeymoon: ['a place for couples', ['romantic', 'luxury']],
  'Family holiday': ['a place that suits children and grandparents together', ['energetic', 'relaxing']],
  Beaches: ['a coast, island or lagoon', ['relaxing', 'energetic']],
  Adventure: ['outdoor activities such as hiking, rafting or diving', ['adventure', 'energetic']],
  Luxury: ['a refined, slower way to see the place', ['luxury', 'cinematic']],
  Wildlife: ['animals in the wild, seen responsibly', ['adventure', 'cinematic']],
  'By water': ['a cruise, river or boat journey', ['relaxing', 'cinematic']],
  'Sacred places': ['a pilgrimage site, temple, church, mosque or monastery that visitors are welcome in', ['spiritual', 'cultural']],
  Mountains: ['peaks, valleys and high lakes', ['cinematic', 'adventure']],
  'Scenic journey': ['a famous road or railway journey', ['adventure', 'cinematic']],
  History: ['an ancient site or historic old town', ['cultural', 'cinematic']],
  'Food and culture': ['dishes, crafts, music and everyday life', ['cultural', 'energetic']],
  'Good value': ['a place where money goes further, without quoting prices', ['energetic', 'relaxing']],
  'Short break': ['a place worth three or four days', ['energetic', 'relaxing']],
  'Season and festivals': ['what is special there in the next three months, such as a festival, blossom or snow', ['cultural', 'energetic']],
};

// format: how the post and its Reel are built. count: the number of scenes [least, most]. heading: shown over
// the list of scenes when some have no picture (default: the name).
export const FORMATS = {
  showcase: { name: 'Destination showcase', heading: 'Places to see', count: [4, 6], guide: 'One destination shown as a short film: the first scene is its most striking view, then one sight a scene.' },
  top5: { name: 'Top 5 places', count: [5, 5], numbered: true, guide: 'Exactly 5 places to visit, numbered. Do not claim an official ranking; they are our picks.' },
  hidden: { name: 'Hidden gems', count: [3, 5], guide: 'Lesser-known places in the country that a first-time visitor usually misses.' },
  things: { name: 'Things to do', count: [6, 8], numbered: true, guide: '6 to 8 things to do, numbered, each tied to a named place.' },
  tips: { name: 'Travel tips', count: [4, 6], numbered: true, guide: 'Practical tips about getting around, etiquette, food, packing or timing there, numbered. place is the tip in 2-5 words; detail says why.' },
  season: { name: 'Best time to visit', count: [3, 5], guide: 'When to go and what each season is like. label is the months ("Mar - May"), place is what that season is best for.' },
  facts: { name: 'Did you know?', heading: 'Places to see', count: [4, 5], guide: 'Surprising, confirmed facts about the place. place is the sight the fact is about; detail is the fact in at most 8 words.' },
  inspire: { name: 'Travel inspiration', heading: 'Places to see', count: [3, 5], guide: 'An original, thoughtful line about travel that grows out of this place, opened in the caption and spread over the scenes: place is the sight, detail is the next few words of the line. Write it yourself. Never quote or imitate a known quotation, and never credit it to anyone.' },
  compare: { name: 'This or that', heading: 'Places to see', count: [4, 6], guide: 'Two destinations in this country for two kinds of traveller, compared fairly. label is the destination, scenes alternate between them.' },
  plan: { name: 'Trip idea', heading: 'Places to see', count: [3, 7], guide: 'A suggested route, one scene a day or stop. label is "Day 1", "Days 2-3" and so on. Call it an idea that we can adjust.' },
};

const indexOfLast = (list, test) => list.findLastIndex(test);
// The entries used least, then longest ago; ties are broken by a number that changes with the turn.
function leastUsed(items, posts, same, seed) {
  return items.map((x, i) => ({ x, k: [posts.filter(p => same(p, x)).length, indexOfLast(posts, p => same(p, x)), (i * 7919 + seed * 104729) % 10007] }))
    .sort((a, b) => a.k[0] - b.k[0] || a.k[1] - b.k[1] || a.k[2] - b.k[2]).map(o => o.x);
}

// The next worldwide posts, best first: [{ country, region, theme, format, mood }]. Region comes first, so
// continents alternate whatever their size; within it, the country that has waited longest. skip: countries
// the researcher has just turned down.
export function nextWorldPlan(history, now, skip = []) {
  const posts = history.filter(h => h.world && !h.skipped).map(h => h.world), turn = posts.length;
  const since = new Date(now - 45 * 86400e3).toISOString().slice(0, 10);
  const resting = new Set([...skip, ...history.filter(h => h.world && h.skipped && h.date >= since).map(h => h.world.country)]);
  const open = COUNTRIES.filter(c => !resting.has(c.country));
  const total = Math.min(...open.map(c => posts.filter(p => p.country === c.country).length));
  // Only countries that have had the fewest turns, from the region seen longest ago.
  const due = open.filter(c => posts.filter(p => p.country === c.country).length === total);
  const region = [...new Set(due.map(c => c.region))].map((r, i) => ({ r, last: indexOfLast(posts, p => p.region === r), tie: (i * 5 + turn) % 12 }))
    .sort((a, b) => a.last - b.last || a.tie - b.tie)[0].r;
  const { country } = leastUsed(due.filter(c => c.region === region), posts, (p, c) => p.country === c.country, turn)[0];
  const before = posts.at(-1) || {};
  const theme = leastUsed(Object.keys(THEMES).filter(t => t !== before.theme && fits(t, region)), posts, (p, t) => p.theme === t, turn)[0];
  const format = leastUsed(Object.keys(FORMATS).filter(f => f !== before.format && (region !== 'Antarctica' || !['compare', 'plan'].includes(f))), posts, (p, f) => p.format === f, turn)[0];
  const lastMood = history.findLast(h => h.mood)?.mood;
  const mood = THEMES[theme][1].find(m => m !== lastMood);
  return { country, region, theme, format, mood };
}
const fits = (theme, region) => region !== 'Antarctica' || ['Wildlife', 'By water', 'Adventure', 'Luxury'].includes(theme);

// The next `count` worldwide posts if each one goes out as planned: the content calendar.
export function worldCalendar(history, from, count) {
  const list = [...history], out = [];
  for (let i = 0; i < count; i++) {
    const day = new Date(from.getTime() + i * 86400e3), world = nextWorldPlan(list, day), date = istDate(day);
    out.push({ date, ...world });
    list.push({ date, world, mood: world.mood });
  }
  return out;
}
export const istDate = d => new Date(d.getTime() + 5.5 * 3600e3).toISOString().slice(0, 10);

export function worldGuide(p) {
  const f = FORMATS[p.format];
  return `A post that makes people want to travel, for followers in India and around the world.
Country or continent: ${p.country} (${p.region})
Theme: ${p.theme}: ${THEMES[p.theme][0]}
Format: ${f.name}. ${f.guide}

Find the destination or destinations there that fit the theme best. Prefer ones that are getting attention now or are at their best in the coming months, over the most obvious choice, as long as they are recognisable on film. If the theme does not suit ${p.country}, use the nearest theme that does, but keep the country and the format.
First check current official travel advice for ${p.country}, from the Indian government or another government. If it advises against travel there or to the area you chose, answer NOT READY. Use this only to decide; do not write about it.
Confirm each place, and each fact about it, on a page you read. Give between ${f.count[0]} and ${f.count[1]} scenes' worth of material, each with a named place that can be filmed. Give no prices.`;
}

export const WORLD_WRITE_GUIDE = `World destination posts: if the brief's KIND is "${WORLD_KIND}", it is about travel anywhere in the world, not one of our packages.
- Build the post and the Reel's scenes the way the brief's FORMAT says. If it is numbered, the scene labels are "1", "2" and so on, in order. Otherwise follow the format for labels, or leave them empty.
- Every scene's place must be a real, named place or thing in that country that can be filmed, and query must find that place, not a look-alike elsewhere.
- Choose scenes that are easy to recognise and often filmed. detail must suit any picture of the place: what it is or does, not a particular view ("Founded in 757", not "Red gate in the lake").
- Give no prices and do not say that we have a package for it. End by saying that we can plan a trip around the reader's dates, and invite them to ask.
- Write for readers in any country: no "from Hyderabad" in the hook, and explain local words.
- Hashtags: mix the destination, the theme and travel in general. Do not add unrelated popular hashtags.`;

const BANNED = /\b(e-?visas?|visas?|flights?|airfares?|airlines?|airports?|insurance)\b/i;
// What is wrong with a worldwide post, as a list of problems (empty if it is fine).
export function checkWorldPost(post, plan) {
  const f = FORMATS[plan.format], problems = [], n = post.scenes.length;
  if (n < f.count[0] || n > f.count[1]) problems.push(`scenes: there are ${n}, but this format needs ${f.count[0] === f.count[1] ? f.count[0] : `${f.count[0]} to ${f.count[1]}`}`);
  if (f.numbered) post.scenes.forEach((s, i) => { if (s.label.trim() !== String(i + 1)) problems.push(`scenes: label "${s.label}" should be "${i + 1}"`); });
  const texts = { card: Object.values(post.card).join(' '), facebook: post.facebook, instagram: post.instagram, x: post.x, youtube: `${post.youtube.title} ${post.youtube.description}`, scenes: post.scenes.map(s => `${s.place} ${s.detail}`).join(' ') };
  for (const [where, text] of Object.entries(texts)) {
    if (/(?:₹|€|\$|£|\bRs\.?|\bINR|\bUSD|\bEUR)\s*\d/i.test(text)) problems.push(`${where}: gives a price`);
    const off = text.match(BANNED);
    if (off) problems.push(`${where}: mentions "${off[0]}", which we don't offer`);
    if (/%\s*off|discount|limited (time|seats|offer)|hurry/i.test(text)) problems.push(`${where}: has a discount or urgency claim`);
  }
  if (!post.sources.length) problems.push('sources: list the pages that confirm the facts');
  const words = `${post.place} ${post.topic} ${post.place_words.join(' ')} ${post.facebook}`.toLowerCase();
  if (!words.includes(plan.country.toLowerCase())) problems.push(`the post does not name ${plan.country}`);
  return problems;
}
