import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { MOODS, MOOD_SEARCHES, chooseMusic, localTrack, rejectTrack } from '../music.js';
import { THEMES } from '../worldwide.js';

const track = (id, more = {}) => ({ id, title: `Track ${id}`, creator: `Maker ${id}`, license: 'by', license_version: '3.0', license_url: 'https://creativecommons.org/licenses/by/3.0/', url: `https://music.example/${id}`, foreign_landing_url: `https://music.example/page/${id}`, duration: 180e3, tags: [{ name: 'instrumental' }], genres: [], ...more });
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'music-')), log = () => {};
const site = (results, broken = []) => async url => (String(url).includes('openverse')
  ? { ok: true, json: async () => ({ results }) }
  : { ok: !broken.some(b => url.endsWith(b)), status: 500, arrayBuffer: async () => new ArrayBuffer(8) });
const pick = (results, history = [], broken) => chooseMusic({ mood: 'romantic', history, dir, log, fetcher: site(results, broken), convert: (a, b) => fs.copyFileSync(a, b) });

test('only commercially usable, editable, instrumental tracks are accepted', () => {
  assert.equal(rejectTrack(track(1)), '');
  for (const l of ['by-nc', 'by-nd', 'by-sa', 'by-nc-sa', 'sampling+', undefined]) assert.ok(rejectTrack(track(1, { license: l })), `accepted ${l}`);
  assert.ok(rejectTrack(track(1, { license_url: '' })));
  assert.ok(rejectTrack(track(1, { creator: '' })));
  assert.ok(rejectTrack(track(1, { tags: [] })));
  assert.ok(rejectTrack(track(1, { tags: [{ name: 'instrumental' }, { name: 'vocal' }] })));
  assert.ok(rejectTrack(track(1, { duration: 10e3 })));
});
test('a used track or a recent musician is passed over, and the credit names title, maker and licence', async () => {
  const t = await pick([track(1), track(2, { creator: 'Maker 9' }), track(3)], [{ music: { id: 'openverse-1', creator: 'Maker 1' } }, { music: { id: 'openverse-8', creator: 'Maker 9' } }]);
  assert.equal(t.id, 'openverse-3');
  assert.match(t.credit, /"Track 3" by Maker 3 \(CC BY 3\.0, shortened\) https:/);
});
test('a failed download moves on to the next track', async () => assert.equal((await pick([track(1), track(2)], [], ['/1'])).id, 'openverse-2'));
test('100 posts in a row never repeat a track while new ones are left', async () => {
  const all = Array.from({ length: 120 }, (_, i) => track(i)), history = [];
  for (let i = 0; i < 100; i++) { const t = await pick(all, history); history.push({ music: { id: t.id, creator: t.creator } }); }
  assert.equal(new Set(history.map(h => h.music.id)).size, 100);
});
test('without the music site, our own tracks take turns', async () => {
  const history = [];
  for (let i = 0; i < 3; i++) { const t = await chooseMusic({ mood: 'romantic', history, dir, log, fetcher: async () => { throw new Error('offline'); } }); history.push({ music: { id: t.id } }); }
  assert.equal(new Set(history.map(h => h.music.id)).size, 3);
  assert.equal(localTrack(history).id, history[0].music.id);
});
test('every theme uses moods that have searches', () => {
  for (const [, moods] of Object.values(THEMES)) { assert.ok(moods.length > 1); for (const m of moods) assert.ok(MOODS.includes(m) && MOOD_SEARCHES[m].length); }
});
