import assert from 'node:assert/strict';
import test from 'node:test';
import sharp from 'sharp';
import { applyVerdicts, confirmFootage } from '../reel.js';

const a = { id: 'a' }, b = { id: 'b' }, c = { id: 'c' };
const scenes = () => [{ title: true, place: 'Hakone', clips: [], photos: [c] }, { place: 'Lake Ashi', detail: 'Gate in view', clips: [a], photos: [b] }];
const shown = s => s.flatMap(scene => [...scene.clips, ...scene.photos].map(item => ({ scene, item })));
const run = (...v) => { const s = scenes(); return applyVerdicts(s, shown(s), v.map(([picture, place, detail]) => ({ picture, place, detail }))); };

test('only a clear yes is kept', () => {
  const r = run([1, 'yes', true], [2, 'no', true], [3, 'unsure', true]);
  assert.equal(r[0].done, true);
  assert.deepEqual([r[1].clips, r[1].photos, r[1].done], [[], [], false]);
});
test('a picture without a verdict is not used', () => assert.equal(run([1, 'yes', true])[1].done, false));
test('a detail that no picture shows is dropped, and kept if one does', () => {
  assert.equal(run([2, 'yes', false], [3, 'yes', false])[1].detail, '');
  assert.equal(run([2, 'yes', false], [3, 'yes', true])[1].detail, 'Gate in view');
});
test('if the check itself fails, no picture is used', async t => {
  t.mock.method(console, 'log', () => {});
  const buffer = await sharp({ create: { width: 60, height: 90, channels: 3, background: 'red' } }).jpeg().toBuffer();
  const client = { beta: { messages: { parse: async () => { throw new Error('busy'); } } } };
  const r = await confirmFootage(client, 'm', { topic: 'x' }, [{ place: 'Lake Ashi', detail: '', clips: [], photos: [{ id: 'p', buffer }] }], '.');
  assert.equal(r[0].done, false);
});
