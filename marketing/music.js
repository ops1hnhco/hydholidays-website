// Music for each Reel, chosen without anyone's help: an instrumental track that suits the post's mood, from
// Openverse (free, no key), that we have not used before. Only CC0 and CC BY tracks are used: both allow
// commercial use and editing, and CC BY asks for a credit, which goes in the captions. If nothing can be
// found or downloaded, the tracks in marketing/music take turns instead, the least recently used first.
// A track: { id, file, title, creator, credit, source, mood }.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ffmpeg } from './media.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const UA = { 'User-Agent': 'HydHolidaysPostAgent/1.0 (https://www.hydholidays.com)' };
const REST = 300; // posts before a track may come back
const CREATOR_REST = 8; // posts before the same musician may come back

// Searches for each mood, best first. Tags on Openverse are single words, so searches are short.
export const MOOD_SEARCHES = {
  cinematic: ['cinematic inspiring', 'epic orchestral', 'cinematic uplifting'],
  romantic: ['romantic piano', 'romantic guitar', 'love strings'],
  adventure: ['adventure', 'uplifting rock', 'epic travel'],
  relaxing: ['relaxing acoustic', 'peaceful guitar', 'chillout'],
  luxury: ['lounge', 'smooth jazz', 'elegant piano'],
  cultural: ['world music', 'ethnic', 'traditional folk'],
  spiritual: ['spiritual', 'meditation flute', 'peaceful ambient'],
  energetic: ['upbeat', 'happy energetic', 'summer dance'],
};
export const MOODS = Object.keys(MOOD_SEARCHES);

const UNSUITABLE = /\b(vocal|vocals|voice|singing|rap|male|female|dark|horror|scary|sad|aggressive|metal|hardcore|noise|8bit|8bits|chiptune|videogame|gamemusic|techno|christmas|xmas|halloween|corporate|speech|podcast)\b/i;
const decode = s => String(s || '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/\s+/g, ' ').trim();

// Why a track may not be used, or '' if it may. Checked for every track, whatever the search asked for.
export function rejectTrack(x) {
  if (!['cc0', 'by'].includes(x.license)) return `licence ${x.license}`;
  if (!/^https?:\/\/creativecommons\.org\/(licenses\/by|publicdomain\/zero)\//.test(x.license_url || '')) return 'no licence link';
  if (x.license === 'by' && !x.creator) return 'no name to credit';
  if (!/^https:\/\//.test(x.url || '')) return 'no download';
  if (x.mature) return 'mature';
  if (!(x.duration >= 60e3 && x.duration <= 600e3)) return 'length';
  const tags = (x.tags || []).map(t => t.name).join(' ');
  if (!/\binstrumental\b/i.test(`${tags} ${x.title}`)) return 'not marked instrumental';
  if (UNSUITABLE.test(`${tags} ${(x.genres || []).join(' ')} ${x.title}`)) return 'unsuitable style';
  return '';
}

const creditOf = x => `"${decode(x.title)}"${x.creator ? ` by ${decode(x.creator)}` : ''} (${x.license === 'cc0' ? 'CC0' : `CC BY ${x.license_version}`}, shortened) ${x.foreign_landing_url || x.license_url}`;

// Tracks used before, oldest first: [{ id, creator }].
const usedTracks = history => history.map(h => h.music).filter(Boolean);

async function search(q, fetcher) {
  const r = await fetcher(`https://api.openverse.org/v1/audio/?${new URLSearchParams({ q, license: 'cc0,by', category: 'music', mature: 'false', page_size: '20' })}`, { headers: UA, signal: AbortSignal.timeout(30e3) });
  if (!r.ok) throw new Error(`Openverse HTTP ${r.status}`);
  return (await r.json()).results || [];
}

// The bundled track used longest ago.
export function localTrack(history, dir = path.join(HERE, 'music')) {
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => /\.mp3$/i.test(f)).sort() : [];
  if (!files.length) return null;
  const used = usedTracks(history).map(m => m.id), last = f => used.lastIndexOf(`local-${f}`);
  const f = files.sort((a, b) => last(a) - last(b))[0];
  return { id: `local-${f}`, file: path.join(dir, f), title: f, creator: '', credit: '', source: 'marketing/music' };
}

export async function chooseMusic({ mood, history, dir, fetcher = fetch, convert = (from, to) => ffmpeg(['-i', from, '-t', '180', '-vn', '-c:a', 'libmp3lame', '-q:a', '3', to]), log = console.log }) {
  const searches = MOOD_SEARCHES[mood] || MOOD_SEARCHES.cinematic, used = usedTracks(history);
  const resting = new Set(used.slice(-REST).map(m => m.id)), recent = new Set(used.slice(-CREATOR_REST).map(m => m.creator).filter(Boolean));
  let tries = 0;
  for (const q of searches) {
    let found;
    try { found = await search(q, fetcher); } catch (err) { log(`Music search "${q}" failed: ${err.message}`); continue; }
    const fit = found.filter(x => !rejectTrack(x) && !resting.has(`openverse-${x.id}`) && !recent.has(decode(x.creator)));
    log(`Music search "${q}" (${mood}): ${fit.length} of ${found.length} tracks may be used`);
    for (const x of fit) {
      if (++tries > 4) break; // at most 4 minutes, then our own tracks
      const raw = path.join(dir, 'music.download'), file = path.join(dir, 'music.mp3');
      try {
        const r = await fetcher(x.url, { headers: UA, signal: AbortSignal.timeout(60e3) });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        fs.writeFileSync(raw, Buffer.from(await r.arrayBuffer()));
        convert(raw, file); // also proves that it is audio
        return { id: `openverse-${x.id}`, file, title: decode(x.title), creator: decode(x.creator), credit: creditOf(x), source: x.foreign_landing_url, licence: x.license_url, mood };
      } catch (err) { log(`  "${decode(x.title)}" could not be used: ${err.message}`); }
      finally { fs.rmSync(raw, { force: true }); }
    }
  }
  log('No new track found; using one of our own');
  return localTrack(history);
}
