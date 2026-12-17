// Checks before a post goes out: is it too much like an earlier one, and is the finished video sound?
import { spawnSync } from 'node:child_process';
import ffmpegPath from 'ffmpeg-static';

// ---- Repeats ----

const STOP = new Set('a an and are as at be but by can do for from has have how i in is it its of on or our so that the their there this to us was we what when where which who why will with you your'.split(' '));
const words = t => new Set(String(t).toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(w => w && !STOP.has(w)));
// 0 (nothing in common) to 1 (the same words).
export function likeness(a, b) {
  const x = words(a), y = words(b);
  if (!x.size || !y.size) return 0;
  const both = [...x].filter(w => y.has(w)).length;
  return both / (x.size + y.size - both);
}
const firstLine = t => String(t).trim().split('\n')[0];
// The lines a follower would notice twice, kept in the history.
export const hooksOf = post => [firstLine(post.facebook), firstLine(post.instagram), post.youtube.title, post.card.headline].map(s => s.trim()).filter(Boolean);

export function repeats(post, history, limit = 0.6) {
  const problems = [];
  for (const line of hooksOf(post)) {
    const old = history.flatMap(h => h.hooks || []).find(o => likeness(line, o) >= limit);
    if (old) problems.push(`"${line}" is too close to an earlier post's "${old}"; open in a different way`);
  }
  return problems;
}

// ---- The finished video ----

// What is wrong with the video file, as a list of problems (empty if it is fine).
export function checkVideo(file, { width = 1080, height = 1920, min = 6, max = 90 } = {}) {
  const r = spawnSync(ffmpegPath, ['-hide_banner', '-nostats', '-i', file, '-vf', 'blackdetect=d=0.7:pix_th=0.06,freezedetect=n=-60dB:d=4', '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1e8 });
  const log = r.stderr || '', problems = [];
  if (r.status !== 0) return [`the video cannot be played: ${log.trim().split('\n').at(-1)}`];
  const d = log.match(/Duration: (\d+):(\d+):([\d.]+)/), seconds = d ? d[1] * 3600 + d[2] * 60 + +d[3] : 0;
  if (seconds < min || seconds > max) problems.push(`it is ${seconds.toFixed(1)} seconds long`);
  if (!new RegExp(`Video: .*\\b${width}x${height}\\b`).test(log)) problems.push(`it is not ${width}x${height}`);
  const loud = log.match(/mean_volume: (-?[\d.]+|-inf) dB/)?.[1];
  if (!loud) problems.push('it has no sound track');
  else if (loud === '-inf' || +loud < -40) problems.push(`its sound is almost silent (${loud} dB)`);
  for (const m of log.matchAll(/black_start:([\d.]+) black_end:([\d.]+)/g)) problems.push(`it is black from ${(+m[1]).toFixed(1)} to ${(+m[2]).toFixed(1)} seconds`);
  for (const m of log.matchAll(/freeze_start: ([\d.]+)/g)) problems.push(`the picture stands still from ${(+m[1]).toFixed(1)} seconds`);
  return problems;
}
