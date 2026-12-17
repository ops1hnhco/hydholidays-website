// The Reel / Short: real video clips of the trip, full screen. It opens with the place and the length of the
// trip, then shows one or two clips for each day with "Day 1", the place and what you do there over them, and
// ends with the price and our contact details. Cuts fall on the beat of the music. Clips are stock footage, so
// Claude looks at frames from every one and only accepts clips that really show that place. A scene without a
// clip gets a photo of the place. Days without either are shown as a list of the plan over the trip's footage.
// 1080x1920 (9:16), up to about 30 seconds. The apps' own buttons cover the top ~220px, the bottom ~430px and
// the lower right edge, so the text stays in the upper middle.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import ffmpegPath from 'ffmpeg-static';
import sharp from 'sharp';
import { z } from 'zod';
import { download, ffmpeg, hasKey, ownClips, searchCommons, searchPhotos, searchVideos } from './media.js';
import { CONTACT, SANS, SERIF, SHADOW, brand, contactFont, draw, fit, loadLogo, logo, paletteFor, pattern } from './styles.js';

const W = 1080, H = 1920;
const CUT = 0.3; // seconds a transition takes
export const MAX_SCENES = 8;
const MAX_POOL = 40, PER_SEARCH = 10; // candidates Claude looks at, and the most from one search

// ---- Finding clips and photos ----

const Picks = z.object({
  reason: z.string().describe('One sentence on the choice'),
  picks: z.array(z.object({ scene: z.number().int(), item: z.number().int().describe('Number of the chosen clip or photo') })),
});

// Three frames of a clip side by side, or the photo, as a small JPEG.
async function look(c, dir) {
  const file = path.join(dir, 'preview'), strip = path.join(dir, 'strip.jpg');
  if (c.own) fs.copyFileSync(c.file, file); else await download(c.preview, file);
  const video = c.files || c.own;
  if (video) ffmpeg(['-i', file, '-vf', `fps=3/${Math.max(1, c.duration)},scale=300:-2,tile=3x1`, '-frames:v', '1', strip]);
  return (await sharp(fs.readFileSync(video ? strip : file)).resize(900, 600, { fit: 'inside' }).jpeg({ quality: 78 }).toBuffer()).toString('base64');
}

// Returns up to two chosen items of the pool for each scene.
async function choose(client, model, post, scenes, pool, what, dir) {
  const shown = [], content = [];
  for (const c of pool) {
    try {
      const data = await look(c, dir);
      shown.push(c);
      content.push({ type: 'text', text: `${what} ${shown.length} (tags: ${c.tags || 'none'})` }, { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data } });
    } catch (err) { console.log(`  ${c.url}: preview failed: ${err.message}`); }
  }
  if (!shown.length) return [];
  const list = scenes.map((s, i) => (s.done ? '' : `SCENE ${i}: ${describe(s)}`)).filter(Boolean).join('\n');
  content.push({ type: 'text', text: `These are candidate stock ${what === 'Clip' ? 'video clips (three frames from each)' : 'photos'} for a short travel Reel by an Indian travel agency about: ${post.topic}. Each scene's label is shown over its picture, so viewers believe they are looking at that place.

${list}

Give each scene the one or two items that suit it best, best first; two only if they are clearly different views. Use an item once only, and try to cover as many scenes as you can, but leave a scene out if none is right. An item must show the place in the scene's label, or an unmistakable example of what the label or its detail says in that same region: for "Day 2: Munnar Tea Gardens", tea hills in Kerala; for "Day 4: Alleppey Houseboat", a Kerala houseboat or backwaters. A similar-looking place elsewhere is not acceptable, and neither is an item whose tags name a different place. The opening scene can be any striking view of the trip. The picture is cropped to a tall 9:16 frame around its centre, so the subject should be near the middle. Items marked "our own clip" were filmed by us at the place named in their tags: use them wherever they fit, before stock footage. Prefer bright, lively pictures with movement: water, boats, people walking, drone views. Reject military aircraft, ships and vehicles, accidents, protests, animation, AI-generated or heavily filtered pictures, watermarks, text, logos, flags, close-up recognisable faces, children as the main subject, and dark or shaky footage. Leaving a scene out is far better than a misleading picture.` });
  const res = await client.beta.messages.parse({
    model, max_tokens: 6000, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
    output_config: { effort: 'medium', format: betaZodOutputFormat(Picks) },
    messages: [{ role: 'user', content }],
  });
  const out = [], taken = new Set();
  for (const { scene, item } of res.parsed_output?.picks || []) {
    const c = shown[item - 1];
    if (c && scenes[scene] && !scenes[scene].done && (out[scene]?.length || 0) < 2 && !taken.has(c.id)) { (out[scene] ||= []).push(c); taken.add(c.id); }
  }
  console.log(`  ${shown.length} ${what.toLowerCase()}s checked, Claude chose ${out.flat().length} for ${out.filter(Boolean).length} of ${scenes.length} scenes: ${res.parsed_output?.reason || res.stop_reason}`);
  return out;
}

const describe = s => (s.title ? `the opening shot, any striking view of ${s.place}` : [s.label, s.place].filter(Boolean).join(': ') + (s.detail ? ` (${s.detail})` : ''));

// Candidates for all the scenes together: each search adds a few in turn, so no search crowds out the others.
// Stock searches match loosely ("Fort Kochi" finds forts in Europe), so tags must name one of the trip's places.
async function findPool(post, queries, searches, skip, name, first = []) {
  const words = [...(post.place_words || []), post.place || ''].flatMap(w => w.toLowerCase().split(/\s+/)).filter(w => w.length > 2);
  const seen = new Set(skip), lists = [first.filter(c => words.some(w => c.tags.toLowerCase().includes(w))).slice(0, 16)];
  if (lists[0].length) console.log(`Our own clips: ${lists[0].length} about the trip`);
  for (const q of [...new Set(queries.filter(Boolean))].slice(0, 14)) {
    for (const search of searches) {
      try {
        const all = await search(q), list = all.filter(c => !seen.has(c.id) && words.some(w => String(c.tags).toLowerCase().includes(w))).slice(0, PER_SEARCH);
        list.forEach(c => seen.add(c.id));
        console.log(`${name} search "${q}": ${list.length} of ${all.length} are about the trip`);
        lists.push(list);
      } catch (err) { console.log(`${name} search "${q}" failed: ${err.message}`); }
    }
  }
  const pool = [];
  for (let i = 0; i < 16; i++) for (const l of lists) if (l[i] && pool.length < MAX_POOL) pool.push(l[i]);
  return pool;
}

// Fills the title and each scene with downloaded clips or photos where they fit. Never throws: a scene
// without a picture is simply left without. Returns [title, ...scenes], each { label, place, detail, clips, photos }.
export async function findFootage(client, model, post, used, dir) {
  const scenes = [{ title: true, place: post.place || post.topic }, ...post.scenes.slice(0, MAX_SCENES)].map(s => ({ ...s, clips: [], photos: [] }));
  const own = ownClips();
  if (!hasKey() && !own.length) return scenes;
  const exact = search => q => search(q, { exact: true });
  const queries = [...post.scenes.map(s => s.query), ...(post.footage_queries || []), ...post.photo_queries];
  try {
    const picks = await choose(client, model, post, scenes, await findPool(post, queries, hasKey() ? [exact(searchVideos)] : [], used, 'Video', own), 'Clip', dir);
    for (const [i, list] of picks.entries()) for (const [n, c] of (list || []).entries()) {
      try { scenes[i].clips.push({ ...c, file: c.own ? c.file : await download(c.files[0].url, path.join(dir, `clip-${i}-${n}.mp4`)) }); scenes[i].done = true; }
      catch (err) { console.log(`  ${c.url}: download failed: ${err.message}`); }
    }
  } catch (err) { console.log(`Choosing clips failed: ${err.message}`); }
  try {
    const missing = scenes.filter(s => !s.done);
    if (missing.length && hasKey()) {
      const wanted = [...missing.filter(s => !s.title).flatMap(s => [s.query, s.place]), ...(missing.some(s => s.title) ? post.photo_queries : [])];
      const picks = await choose(client, model, post, scenes, await findPool(post, wanted, [exact(searchPhotos), searchCommons], used, 'Photo'), 'Photo', dir);
      for (const [i, list] of picks.entries()) for (const c of list || []) {
        const r = await fetch(c.image, { headers: { 'User-Agent': 'HydHolidaysPostAgent/1.0 (https://www.hydholidays.com)' } });
        if (r.ok) { scenes[i].photos.push({ ...c, buffer: Buffer.from(await r.arrayBuffer()) }); scenes[i].done = true; }
        else console.log(`  ${c.url}: HTTP ${r.status}`);
      }
    }
  } catch (err) { console.log(`Choosing photos failed: ${err.message}`); }
  return scenes;
}

// ---- A second, strict look ----

const Verdicts = z.object({ verdicts: z.array(z.object({
  picture: z.number().int(),
  seen: z.string().describe('What the picture shows, in one sentence, before comparing it with the label'),
  place: z.enum(['yes', 'no', 'unsure']).describe('Is this the place in the label?'),
  detail: z.boolean().describe('false if the detail names something to see that this picture does not show'),
})) });

// Keeps the pictures that were confirmed. A detail that no picture left in its scene bears out is dropped, and
// pictures that do bear it out come first. Anything without a clear yes counts as a no. shown: [{ scene, item }].
export function applyVerdicts(scenes, shown, verdicts) {
  const by = new Map(verdicts.map(v => [shown[v.picture - 1]?.item, v]));
  const ok = x => by.get(x)?.place === 'yes', bears = x => Boolean(by.get(x)?.detail);
  return scenes.map(s => {
    const keep = list => list.filter(ok).sort((a, b) => bears(b) - bears(a));
    const clips = keep(s.clips), photos = keep(s.photos), left = [...clips, ...photos];
    return { ...s, clips, photos, done: left.length > 0, detail: left.length && !left.some(bears) ? '' : s.detail };
  });
}

// What viewers will see of a clip (three moments) or photo, cropped as it is in the Reel.
async function asShown(x, dir) {
  const crop = b => sharp(b).rotate().resize(432, 768, { fit: 'cover', position: x.file ? 'centre' : sharp.strategy.attention }).jpeg({ quality: 82 }).toBuffer();
  if (!x.file) return [await crop(x.buffer)];
  const out = [];
  for (const at of [0.2, 0.5, 0.8]) {
    const frame = path.join(dir, 'frame.jpg');
    ffmpeg(['-ss', (x.duration * at).toFixed(2), '-i', x.file, '-frames:v', '1', frame]);
    out.push(await crop(fs.readFileSync(frame)));
  }
  return out;
}

// Looks again at each chosen picture beside its exact label. If the check itself fails, nothing is confirmed.
export async function confirmFootage(client, model, post, scenes, dir) {
  const shown = scenes.flatMap(scene => [...scene.clips, ...scene.photos].map(item => ({ scene, item })));
  if (!shown.length) return scenes;
  let verdicts = [];
  try {
    const content = [];
    for (const [i, { scene: s, item }] of shown.entries()) {
      content.push({ type: 'text', text: `PICTURE ${i + 1}. Label: ${s.title ? `${s.place} (opening shot: any view of this destination)` : s.place}. Detail: ${s.detail || 'none'}. Its own tags: ${item.tags || 'none'}` });
      for (const b of await asShown(item, dir)) content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: b.toString('base64') } });
    }
    content.push({ type: 'text', text: `These pictures were chosen for a travel Reel about ${post.topic}. Each is shown to the public with its label and detail, and nobody else checks them. Be the last, strict check: someone who lives there must not find a mistake. A clip is shown as three frames.

For each picture, first say what you see, then compare.
- place is "yes" only if you can tell that it is the labelled place itself, from landmarks, the shape of the land, writing, or tags that name it and agree with the picture. Another lake, temple, beach or town in the same region is "no", however similar. For example, a lake with Mount Fuji rising straight from its far shore is one of the Fuji Five Lakes, not Lake Ashi, where the mountain stands behind hills.
- A close-up, texture, plain water, sky or anything else that could be anywhere is "no", and so is a picture that does not show what the label names (a boat trip needs that boat trip).
- "unsure" if you cannot tell. It is then not used, which is fine.
- detail is false if it names something to see (a gate in the lake, a view, a kind of ship) that the picture does not show. It is true if there is no detail, or it is only background, such as a date or an old name.` });
    const res = await client.beta.messages.parse({
      model, max_tokens: 8000, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
      output_config: { effort: 'medium', format: betaZodOutputFormat(Verdicts) },
      messages: [{ role: 'user', content }],
    });
    verdicts = res.parsed_output?.verdicts || [];
  } catch (err) { console.log(`Picture check failed, so no picture is confirmed: ${err.message}`); }
  for (const v of verdicts) console.log(`  Picture check, ${shown[v.picture - 1]?.scene.place}: ${v.place}${v.detail ? '' : ', detail not shown'}. ${v.seen}`);
  return applyVerdicts(scenes, shown, verdicts);
}

// Footage for posts that go out unseen: found, checked strictly, and searched for once more where it fell short.
export async function findConfirmedFootage(client, model, post, used, dir) {
  const first = await findFootage(client, model, post, used, dir);
  const scenes = await confirmFootage(client, model, post, first, dir);
  const missing = scenes.filter(s => !s.title && !s.done);
  if (!missing.length) return scenes;
  console.log(`Looking again for: ${missing.map(s => s.place).join(', ')}`);
  const again = path.join(dir, 'again');
  fs.mkdirSync(again, { recursive: true }); // apart, so the clips already chosen are not overwritten
  const seen = new Set([...used, ...first.flatMap(s => [...s.clips, ...s.photos]).map(x => x.id)]);
  const more = await confirmFootage(client, model, post, await findFootage(client, model, { ...post, scenes: missing.map(({ label, place, detail, query }) => ({ label, place, detail, query })) }, seen, again), again);
  return scenes.map(s => (s.title ? (s.done ? s : more[0]) : s.done ? s : more[1 + missing.indexOf(s)]));
}

// ---- Text ----

// One bright colour a day for the place names, so a feed of Reels doesn't look the same.
const ACCENTS = ['#ffe14d', '#7df0e0', '#ffb45c', '#ffffff'];
const glow = 'filter="url(#deep)"';
const DEEP = '<filter id="deep" x="-10%" y="-30%" width="120%" height="170%"><feGaussianBlur in="SourceAlpha" stdDeviation="7"/><feOffset dy="3"/><feComponentTransfer><feFuncA type="linear" slope="0.85"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>';
const SHADE = '<linearGradient id="top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0.6"/><stop offset="0.6" stop-color="#000" stop-opacity="0.35"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>';
const svg = s => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs>${SHADOW}${DEEP}${SHADE}</defs>${s}</svg>`)).png().toBuffer();
const mid = { anchor: 'middle', extra: glow };
const C = W / 2;
const shade = `<rect width="${W}" height="1050" fill="url(#top)"/>`;

// Each text function returns { base, layers }: base is still, each layer comes in on its own at `at` seconds.
async function titleText(t, accent, p) {
  const big = await fit(t.big, { font: SERIF, weight: 700, lh: 1.02 }, 920, 3, t.big.length > 18 ? 130 : 200, 60);
  const small = await fit(t.small, { font: SANS, weight: 700 }, 860, 2, 68, 34), price = await fit(t.price || '', { font: SANS, weight: 700, lh: 1.2 }, 780, 2, 46, 28);
  let y = 350;
  const a = draw(big, C, y, accent, mid); y += big.h + 22;
  const b = draw(small, C, y, '#fff', mid); y += small.h + 44;
  const w = Math.max(0, ...(price.ws || [])) + 80, h = price.h + 36;
  const c = price.lines.length ? `<rect x="${C - w / 2}" y="${y}" width="${w}" height="${h}" rx="${Math.min(46, h / 2)}" fill="${p.deep}"/>${draw(price, C, y + 18, '#fff', { anchor: 'middle' })}` : '';
  return { base: shade, layers: [{ s: a, at: 0, move: 'zoom' }, { s: b, at: 0.35, move: 'up' }, ...(c ? [{ s: c, at: 0.75, move: 'up' }] : [])] };
}

async function sceneText(s, accent, n, total) {
  const l = await fit(s.label || '', { font: SERIF, italic: true }, 800, 1, 96, 50), b = await fit(s.place, { font: SANS, weight: 700, lh: 1.08 }, 900, 3, 92, 46);
  const d = await fit(s.detail || '', { font: SANS, weight: 700, lh: 1.25 }, 760, 2, 44, 28);
  const y = 360, yb = y + l.h + (l.h ? 8 : 0), yd = yb + b.h + 30, w = Math.max(0, ...(d.ws || [])) + 110, x = C - w / 2, h = d.h + 34;
  // A bar at the top shows how far along the trip we are.
  const gap = 10, seg = (880 - gap * (total - 1)) / total;
  const bar = Array.from({ length: total }, (_, i) => `<rect x="${100 + i * (seg + gap)}" y="268" width="${seg}" height="8" rx="4" fill="${i <= n ? accent : '#ffffff'}" fill-opacity="${i <= n ? 1 : 0.4}"/>`).join('');
  const pin = `<path transform="translate(${x + 28} ${yd + h / 2 - 22})" d="M16 0C7 0 0 7 0 16c0 12 16 28 16 28s16-16 16-28C32 7 25 0 16 0zm0 22a6 6 0 1 1 0-12 6 6 0 0 1 0 12z" fill="${accent}"/>`;
  return { base: shade + bar, layers: [
    ...(l.lines.length ? [{ s: draw(l, C, y, '#fff', mid), at: 0.1, move: 'left' }] : []),
    { s: draw(b, C, yb, accent, mid), at: 0.25, move: 'zoom' },
    ...(d.lines.length ? [{ s: `<rect x="${x}" y="${yd}" width="${w}" height="${h}" rx="${Math.min(40, h / 2)}" fill="#000" fill-opacity="0.55"/>${pin}${draw(d, x + 78 + (w - 110) / 2, yd + 17, '#fff', { anchor: 'middle' })}`, at: 0.6, move: 'up' }] : []),
  ] };
}

// The days as a list, for when some have no picture of their own.
async function planText(scenes, accent, heading = 'Your plan') {
  const rows = [], head = await fit(heading, { font: SERIF, weight: 700 }, 800, 1, 110, 60);
  for (const s of scenes.slice(0, MAX_SCENES)) rows.push([await fit(s.label || '•', { font: SANS, weight: 700 }, 210, 1, 42, 24), await fit(s.place, { font: SANS, weight: 700, lh: 1.15 }, 580, 2, 46, 28)]);
  let y = 330 + head.h + 40;
  const layers = [{ s: draw(head, C, 330, '#fff', mid), at: 0, move: 'zoom' }];
  rows.forEach(([l, b], i) => {
    const h = Math.max(l.h, b.h);
    layers.push({ s: draw(l, 130, y + (b.lh - l.lh) / 2, '#fff', { extra: glow }) + draw(b, 360, y, accent, { extra: glow }), at: 0.2 + i * 0.12, move: 'left' });
    y += h + Math.min(34, 620 / rows.length - 46 > 8 ? 34 : 18);
  });
  return { base: `<rect width="${W}" height="${H}" fill="#000" fill-opacity="0.5"/>`, layers };
}

// A phone in a green circle: the contact bar's and ending's WhatsApp mark.
const phone = (cx, cy, r, bg = '#25d366', fg = '#fff') => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${bg}"/><path transform="translate(${cx - r * 0.5} ${cy - r * 0.5}) scale(${r / 24})" fill="${fg}" d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z"/>`;

// Our logo, WhatsApp number and website, on every scene above the apps' buttons.
async function contactBar(p) {
  const num = await fit('+91 70750 40406', { font: SANS, weight: 700 }, 470, 1, 50, 34), site = await fit('hydholidays.com', { font: SANS, weight: 700 }, 420, 1, 30, 20);
  const w = 700, h = 128, x = C - w / 2, y = 1336;
  return `<rect x="${x + 4}" y="${y + 6}" width="${w}" height="${h}" rx="${h / 2}" fill="#000" fill-opacity="0.25"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="#fff"/>
    ${logo(x + h / 2, y + h / 2, 52)}${draw(num, x + 134, y + 18, '#151a1c')}${draw(site, x + 136, y + 76, p.deep)}${phone(x + w - h / 2, y + h / 2, 40)}`;
}

async function endText(t, accent, p) {
  const big = await fit(t.big, { font: SERIF, weight: 700, lh: 1.05 }, 900, 2, 104, 56), price = await fit(t.price || '', { font: SANS, weight: 700, lh: 1.2 }, 860, 2, 52, 30);
  const head = await fit('Book on WhatsApp', { font: SANS, weight: 700 }, 760, 1, 50, 32), num = await fit('+91 70750 40406', { font: SANS, weight: 700 }, 660, 1, 84, 48);
  const site = await fit('hydholidays.com', { font: SANS, weight: 700 }, 600, 1, 54, 34), cta = await fit(t.cta, { font: SANS, weight: 700 }, 720, 1, 36, 24), name = await fit('Hyderabad Holidays Co.', brand, 860, 1, 52, 36);
  let y = 560;
  const a = draw(big, C, y, accent, mid); y += big.h + 10;
  const b = draw(price, C, y, '#fff', mid); y += price.h + 50;
  const cardY = y, cw = 900, ch = head.h + num.h + 90, cx = C - cw / 2;
  const card = `<rect x="${cx}" y="${cardY}" width="${cw}" height="${ch}" rx="40" fill="#25d366"/>${draw(head, C, cardY + 26, '#fff', { anchor: 'middle' })}${phone(cx + 90, cardY + 30 + head.h + num.h / 2, 44, '#fff', '#25d366')}${draw(num, C + 40, cardY + 40 + head.h, '#fff', { anchor: 'middle' })}`;
  y += ch + 30;
  const sw = site.ws[0] + 100, sp = `<rect x="${C - sw / 2}" y="${y}" width="${sw}" height="${site.h + 40}" rx="${(site.h + 40) / 2}" fill="#fff"/>${draw(site, C, y + 20, p.deep, { anchor: 'middle' })}`;
  y += site.h + 70;
  return { base: `<rect width="${W}" height="${H}" fill="#000" fill-opacity="0.58"/>`, layers: [
    { s: logo(C, 400, 110) + a, at: 0, move: 'zoom' }, { s: b, at: 0.3, move: 'up' }, { s: card, at: 0.55, move: 'zoom' }, { s: sp, at: 0.8, move: 'up' },
    { s: draw(name, C, y, '#fff', mid) + draw(cta, C, y + name.h + 12, accent, mid), at: 1.0, move: 'up' }] };
}

// ---- Music ----

// Finds the beat of a track and where its liveliest stretch starts: { start, beat } in seconds.
export function musicBeat(file, length = 30) {
  const rate = 11025, hop = 128, dt = hop / rate;
  const pcm = execFileSync(ffmpegPath, ['-loglevel', 'error', '-i', file, '-t', '120', '-ac', '1', '-ar', String(rate), '-f', 's16le', '-'], { maxBuffer: 1e8 });
  const x = new Int16Array(pcm.buffer, pcm.byteOffset, Math.floor(pcm.length / 2)), n = Math.floor(x.length / hop);
  const e = Array.from({ length: n }, (_, i) => { let t = 0; for (let k = i * hop; k < (i + 1) * hop; k++) t += x[k] * x[k]; return Math.log(1 + t / hop); });
  const on = e.map((v, i) => (i < 4 ? 0 : Math.max(0, v - e[i - 4]))), mean = on.reduce((a, b) => a + b, 0) / (n || 1), o = on.map(v => v - mean);
  let best = [-Infinity, 0.5];
  for (let lag = Math.round(0.4 / dt); lag <= Math.round(0.8 / dt); lag++) { // 75-150 beats a minute
    let t = 0;
    for (let i = lag * 2; i < n; i++) t += o[i] * (o[i - lag] + 0.5 * o[i - lag * 2]);
    if (t / (n - lag * 2) > best[0]) best = [t / (n - lag * 2), lag * dt];
  }
  const beat = best[1], step = beat / dt;
  let phase = [-Infinity, 0];
  for (let p = 0; p < step; p++) { let t = 0; for (let i = p; i < n; i += step) t += on[Math.round(i)] || 0; if (t > phase[0]) phase = [t, p]; }
  // The loudest stretch of the needed length, starting on a beat.
  const sum = [0]; for (const v of e) sum.push(sum[sum.length - 1] + v);
  const need = Math.round(length / dt);
  let at = [-Infinity, phase[1]];
  for (let i = phase[1]; i + need < n; i += step) { const k = Math.round(i), v = sum[k + need] - sum[k]; if (v > at[0]) at = [v, i]; }
  return { start: at[1] * dt, beat };
}

// ---- Video ----

// Cuts take turns: a whip (fast slide with motion blur), a zoom punch (both shots zoom through a blur) and a
// flash (a burst of light). Each is short, and lands on the beat.
const CUTS = [['whip', 'slideleft', 0], ['zoom'], ['whip', 'slideup', 90], ['flash'], ['whip', 'slideright', 0], ['zoom'], ['whip', 'slidedown', 90], ['flash']];
const GRADE = 'eq=contrast=1.06:saturation=1.16,unsharp=5:5:0.4';

// scenes: from findFootage. title: { big, small, price, cta, list }; list heads the list of scenes.
export async function renderReel({ title, scenes, look: turn, music, dir, out }) {
  await loadLogo();
  const p = paletteFor(turn), accent = ACCENTS[turn % ACCENTS.length];
  const plain = { photo: await sharp(pattern(W, H, p)).png().toBuffer() };
  const pics = s => [...s.clips.map(clip => ({ clip })), ...s.photos.map(x => ({ photo: x.buffer }))].slice(0, 2);
  const days = scenes.slice(1).filter(s => pics(s).length);
  const all = scenes.slice(1), listed = all.length > 0 && days.length < all.length; // some days have no picture
  // The opening and closing shots borrow a day's picture if they have none of their own.
  const own = pics(scenes[0]), borrowed = days.flatMap(pics);
  const first = own.length ? own : borrowed.slice(-2).reverse(), last = own.length ? own[own.length - 1] : borrowed[0];

  // Scene lengths are whole beats, near 3 seconds; two shots in a scene swap on a beat.
  let start = 0, beat = 0.5;
  if (music) try { ({ start, beat } = musicBeat(music)); } catch (err) { console.log(`Music beat not found: ${err.message}`); }
  const beats = sec => Math.max(2, Math.round(sec / beat / 2) * 2) * beat;
  const parts = [
    { pics: first.length ? first : [plain], seconds: beats(3), text: await titleText(title, accent, p) },
    ...await Promise.all(days.map(async (s, i) => ({ pics: pics(s).length ? pics(s) : [plain], seconds: beats(3), text: await sceneText(s, accent, i, days.length) }))),
    ...(listed ? [{ pics: first.length ? [...first].reverse() : [plain], seconds: beats(all.length > 5 ? 5 : 4), late: true, text: await planText(all, accent, title.list) }] : []),
    { pics: [last || plain], seconds: beats(3.8), late: true, text: await endText(title, accent, p) },
  ];
  const total = parts.reduce((t, s) => t + s.seconds, 0);
  const bar = await contactBar(p);

  const inputs = [], f = [];
  let k = 0, image = 0;
  const still = async s => { const file = path.join(dir, `layer-${image++}.png`); fs.writeFileSync(file, await svg(s)); return file; };
  for (const [i, part] of parts.entries()) {
    part.pics = part.pics.slice(0, 2);
    const full = part.seconds + (i < parts.length - 1 ? CUT : 0), n = part.pics.length;
    for (const [j, s] of part.pics.entries()) {
      const d = n === 1 ? full : j ? full - part.seconds / 2 : part.seconds / 2;
      const tail = `trim=duration=${d.toFixed(3)},setpts=PTS-STARTPTS,setsar=1,format=yuv420p,settb=1/30`;
      if (s.clip) {
        // Slow a short clip down a little rather than freezing it. Each shot starts with a quick push back.
        const slow = Math.min(1.5, Math.max(1, d / s.clip.duration)), room = Math.max(0, s.clip.duration - d / slow - 0.2);
        inputs.push('-ss', (room * (part.late ? 0.9 : 0.3)).toFixed(2), '-t', (d / slow + 0.2).toFixed(2), '-i', s.clip.file);
        const z = '(1+0.1*pow(max(0,1-t/0.45),2))';
        f.push(`[${k++}:v]setpts=(PTS-STARTPTS)*${slow.toFixed(3)},fps=30,scale=${W}:${H}:force_original_aspect_ratio=increase:flags=lanczos,crop=${W}:${H},tpad=stop_mode=clone:stop_duration=${full},` +
          `scale=w='2*ceil(${W}*${z}/2)':h='2*ceil(${H}*${z}/2)':eval=frame,crop=${W}:${H},${GRADE},${tail}[s${i}_${j}]`);
      } else {
        const file = path.join(dir, `shot-${i}-${j}.jpg`), frames = Math.ceil(d * 30) + 2, m = (i + j) % 3;
        fs.writeFileSync(file, await sharp(s.photo).rotate().resize(W, H, { fit: 'cover', position: sharp.strategy.attention }).jpeg({ quality: 92 }).toBuffer());
        inputs.push('-i', file);
        const move = m === 0 ? `z='1+0.16*on/${frames}':x='iw/2*(1-1/zoom)':y='ih/2*(1-1/zoom)'` : m === 1 ? `z='1.16':x='(iw-iw/zoom)*on/${frames}':y='ih/2*(1-1/zoom)'` : `z='1.16-0.14*on/${frames}':x='iw/2*(1-1/zoom)':y='ih/2*(1-1/zoom)'`;
        f.push(`[${k++}:v]scale=2160:3840,zoompan=${move}:d=${frames}:s=${W}x${H}:fps=30,${GRADE},${tail}[s${i}_${j}]`);
      }
    }
    f.push(`${part.pics.map((_, j) => `[s${i}_${j}]`).join('')}concat=n=${n}:v=1:a=0[v${i}]`);
    let cur = `v${i}`;
    const add = (file, filter, pos) => {
      inputs.push('-loop', '1', '-framerate', '30', '-t', full.toFixed(3), '-i', file);
      f.push(`[${k}:v]format=rgba${filter}[l${k}];[${cur}][l${k}]overlay=${pos}:eof_action=repeat[w${k}]`);
      cur = `w${k++}`;
    };
    add(await still(part.text.base + (part.late ? '' : bar)), '', '0:0');
    for (const layer of part.text.layers) {
      const at = layer.at + (i ? CUT * 0.6 : 0), u = `max(0,1-max(0,t-${at})/0.4)`;
      const fade = layer.at === 0 && !i ? '' : `,fade=t=in:st=${at}:d=0.2:alpha=1`;
      if (layer.move === 'zoom') add(await still(layer.s), `${fade},scale=w='2*ceil(${W}*(1+0.12*pow(${u},3))/2)':h=-2:eval=frame`, `x='(W-w)/2':y='(H-h)*0.27'`);
      else add(await still(layer.s), fade, layer.move === 'left' ? `x='-140*pow(${u},3)':y=0` : `x=0:y='60*pow(${u},3)'`);
    }
    f.push(`[${cur}]trim=duration=${full.toFixed(3)},setpts=PTS-STARTPTS,fps=30,settb=1/30,format=yuv420p[c${i}]`);
  }
  let last2 = 'c0', t = 0;
  const cuts = [];
  for (let i = 1; i < parts.length; i++) {
    t += parts[i - 1].seconds;
    const [kind, slide, angle] = CUTS[(turn + i) % CUTS.length], d = kind === 'whip' ? 0.24 : 0.16;
    f.push(`[${last2}][c${i}]xfade=transition=${kind === 'whip' ? slide : 'fade'}:duration=${d}:offset=${t.toFixed(3)}[x${i}]`);
    cuts.push({ kind, angle, at: t + d / 2, d });
    last2 = `x${i}`;
  }
  // The blur, zoom and light for each cut, as functions of time.
  const near = (c, r) => `max(0,1-abs(t-${c.at.toFixed(3)})/${r})`;
  const zooms = cuts.filter(c => c.kind === 'zoom'), flashes = cuts.filter(c => c.kind !== 'whip');
  const fx = [];
  for (const c of cuts.filter(c => c.kind === 'whip')) fx.push(`dblur=angle=${c.angle}:radius=60:enable='between(t,${(c.at - c.d / 2).toFixed(3)},${(c.at + c.d / 2).toFixed(3)})'`);
  if (zooms.length) {
    const z = `(1+0.3*(${zooms.map(c => `pow(${near(c, 0.22)},2)`).join('+')}))`;
    fx.push(`scale=w='2*ceil(${W}*${z}/2)':h='2*ceil(${H}*${z}/2)':eval=frame,crop=${W}:${H}`);
    for (const c of zooms) fx.push(`avgblur=sizeX=18:sizeY=18:enable='between(t,${(c.at - 0.09).toFixed(3)},${(c.at + 0.09).toFixed(3)})'`);
  }
  if (flashes.length) fx.push(`eq=brightness='0.45*(${flashes.map(c => `pow(${near(c, c.kind === 'flash' ? 0.12 : 0.07)},2)`).join('+')})':eval=frame`);
  if (fx.length) { f.push(`[${last2}]${fx.join(',')}[fx]`); last2 = 'fx'; }
  inputs.push(...(music ? ['-stream_loop', '-1', '-ss', start.toFixed(2), '-i', music] : ['-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo']));
  f.push(`[${last2}]fade=t=out:st=${(total - 0.4).toFixed(3)}:d=0.4,format=yuv420p[v]`, `[${k}:a]atrim=duration=${total.toFixed(3)},loudnorm=I=-15:TP=-1.5:LRA=11,aresample=44100,afade=t=in:st=0:d=0.1,afade=t=out:st=${(total - 2).toFixed(3)}:d=2[a]`);
  ffmpeg([...inputs, '-filter_complex', f.join(';'), '-map', '[v]', '-map', '[a]', '-t', total.toFixed(3), '-r', '30',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-maxrate', '12M', '-bufsize', '24M', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', out]);
  return out;
}
