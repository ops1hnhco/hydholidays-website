// Adds our own video clips for the Reels: from trips, customers (with their permission) or suppliers.
// Put the phone videos in a folder named after the place, then run:
//   node add-clips.js "C:\Users\me\Videos\Munnar"            place = the folder's name
//   node add-clips.js "C:\Users\me\Videos\trip1" --place "Alleppey houseboat"
// Each clip is cut to its first 15 seconds, made 1080 pixels wide or high, and saved without sound or the
// phone's details (location, phone model) in clips/<place>/. Commit and push clips/ for the Reels to use it.
// The Reels use these clips first for any day whose place matches the folder name.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ffmpegPath from 'ffmpeg-static';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2), at = args.indexOf('--place');
const place = at >= 0 ? args.splice(at, 2)[1] : null;
const src = args[0];
if (!src || !fs.existsSync(src)) {
  console.log('Usage: node add-clips.js <folder or video file> [--place "Munnar tea gardens"]');
  process.exit(1);
}
const files = fs.statSync(src).isDirectory()
  ? fs.readdirSync(src).filter(f => /\.(mp4|mov|m4v|mkv|webm|avi|3gp)$/i.test(f)).map(f => path.join(src, f))
  : [src];
const name = (place || path.basename(fs.statSync(src).isDirectory() ? src : path.dirname(src))).trim();
const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const dir = path.join(HERE, 'clips', slug);
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, 'place.txt'), name + '\n');

let added = 0;
for (const f of files) {
  const out = path.join(dir, path.basename(f).replace(/\.\w+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.mp4');
  try {
    execFileSync(ffmpegPath, ['-y', '-loglevel', 'error', '-i', f, '-t', '15', '-an', '-map_metadata', '-1', '-map_chapters', '-1',
      '-vf', "scale='if(gt(iw,ih),-2,1080)':'if(gt(iw,ih),1080,-2)',fps=30", '-c:v', 'libx264', '-preset', 'slow', '-crf', '22',
      '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['ignore', 'ignore', 'pipe'] });
    console.log(`Added ${path.relative(HERE, out)} (${(fs.statSync(out).size / 1e6).toFixed(1)} MB)`);
    added++;
  } catch (err) { console.log(`Skipped ${f}: ${String(err.stderr || err.message).trim().split('\n').pop()}`); }
}
console.log(`${added} of ${files.length} clips added for "${name}". Now commit and push the clips folder.`);
