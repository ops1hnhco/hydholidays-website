import assert from 'node:assert/strict';
import test from 'node:test';
import { searchCommons } from '../media.js';

const page = { index: 1, title: 'File:Fuji.jpg', imageinfo: [{ thumburl: 'https://x/fuji.jpg', mime: 'image/jpeg', width: 2000, height: 3000, descriptionurl: 'https://x', extmetadata: { LicenseShortName: { value: 'CC BY 4.0' }, Artist: { value: 'A' } } }] };
test('an empty answer from Wikimedia Commons is asked again', async t => {
  const answers = [{ error: { code: 'ratelimited' } }, {}, { query: { pages: { 1: page } } }];
  t.mock.method(globalThis, 'fetch', async () => ({ ok: true, json: async () => answers.shift() }));
  assert.equal((await searchCommons('Mount Fuji')).length, 1);
  assert.equal(answers.length, 0);
});
