import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { ffmpeg } from '../media.js';
import { checkVideo, likeness, repeats } from '../quality.js';

test('reworded copies are caught and different lines are not', () => {
  assert.ok(likeness('Have you ever seen the sunrise over Mount Fuji?', 'Ever seen sunrise over Mount Fuji?') >= 0.6);
  assert.ok(likeness('Five quiet beaches in Okinawa', 'Why Peru is more than Machu Picchu') < 0.2);
  const post = { facebook: 'Collect memories in Norway, not things\nmore', instagram: 'Northern lights tonight?', youtube: { title: 'Norway by rail' }, card: { headline: 'Norway' } };
  assert.equal(repeats(post, [{ topic: 'old entry' }]).length, 0);
  assert.equal(repeats(post, [{ hooks: ['Collect memories, not things, in Norway'] }]).length, 1);
});

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'video-'));
const make = (name, video, audio) => { const f = path.join(dir, name); ffmpeg(['-f', 'lavfi', '-i', video, '-f', 'lavfi', '-i', audio, '-t', '8', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', f]); return f; };
const moving = 'testsrc2=s=1080x1920:r=30', tone = 'sine=f=440';
test('a sound video passes', () => assert.deepEqual(checkVideo(make('good.mp4', moving, tone)), []));
test('silent, black, still, wrongly sized and broken videos are caught', () => {
  assert.match(checkVideo(make('silent.mp4', moving, 'anullsrc')).join(), /silent/);
  assert.match(checkVideo(make('black.mp4', 'color=black:s=1080x1920:r=30', tone)).join(), /black/);
  assert.match(checkVideo(make('still.mp4', 'color=red:s=1080x1920:r=30', tone)).join(), /still/);
  assert.match(checkVideo(make('wide.mp4', 'testsrc2=s=1920x1080:r=30', tone)).join(), /1080x1920/);
  fs.writeFileSync(path.join(dir, 'bad.mp4'), 'x');
  assert.match(checkVideo(path.join(dir, 'bad.mp4')).join(), /cannot be played/);
});
