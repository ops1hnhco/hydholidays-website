// Makes the smaller image files the pages ask for, with the Chromium that the tests already use (no extra
// image library). Re-run after replacing a photo:   node scripts/make-images.js
// (set PW_CHROMIUM to a Chromium/Chrome executable if Playwright's own is not installed)
//   images/<name>.webp      package lead photo, 800 x 450 WebP (package pages, larger screens)
//   images/<name>-sq.webp   the same photo cropped to a centred square, 450 x 450 (package pages on phones)
//   images/brand/seal-96.webp, seal-128.webp   the seal at the sizes the header and footer show (2x), with transparency
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const pw = (() => { for (const p of [process.env.PLAYWRIGHT_MODULE, 'playwright', path.join(root, 'tests', 'node_modules', 'playwright')]) { try { return require(p); } catch {} } throw new Error('Playwright not found: set PLAYWRIGHT_MODULE'); })();
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const P = Function('return ' + app.match(/const P=(\[[\s\S]*?\]);/)[1])();
const Q = 0.62; // WebP quality: no visible loss on these 800px photos

const jobs = [];
// package lead photos (same rule as imgSrc in app.js)
for (const name of new Set(P.filter(x => x.img !== false).map(x => x.img || x.n.toLowerCase()))) {
  const src = `images/${name}.jpg`; if (!fs.existsSync(path.join(root, src))) continue;
  jobs.push({ src, out: `images/${name}.webp`, w: 800, h: 450, type: 'image/webp', q: Q });
  jobs.push({ src, out: `images/${name}-sq.webp`, w: 450, h: 450, crop: 'square', type: 'image/webp', q: Q });
}
// (the homepage hero WebPs are not re-encoded here: this encoder made them larger than the originals)
for (const s of [96, 128]) jobs.push({ src: 'images/brand/seal.png', out: `images/brand/seal-${s}.webp`, w: s, h: s, type: 'image/webp', q: 0.85 });

(async () => {
  const b = await pw.chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
  const p = await b.newPage();
  let saved = 0;
  for (const j of jobs) {
    const data = fs.readFileSync(path.join(root, j.src)).toString('base64');
    const mime = j.src.endsWith('.png') ? 'image/png' : 'image/jpeg';
    const out = await p.evaluate(async ({ data, mime, j }) => {
      const bmp = await createImageBitmap(await (await fetch(`data:${mime};base64,${data}`)).blob());
      let sx = 0, sy = 0, sw = bmp.width, sh = bmp.height;
      if (j.crop === 'square') { const s = Math.min(sw, sh); sx = (sw - s) / 2; sy = (sh - s) / 2; sw = sh = s; }
      const w = j.w || sw, h = j.h || sh, c = new OffscreenCanvas(w, h), x = c.getContext('2d');
      x.imageSmoothingQuality = 'high'; x.drawImage(bmp, sx, sy, sw, sh, 0, 0, w, h);
      const blob = await c.convertToBlob({ type: j.type, quality: j.q });
      const u = new Uint8Array(await blob.arrayBuffer()); let s = '';
      for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
      return btoa(s);
    }, { data, mime, j });
    const buf = Buffer.from(out, 'base64'), file = path.join(root, j.out);
    const before = fs.existsSync(file) ? fs.statSync(file).size : 0;
    fs.writeFileSync(file, buf); saved += before ? before - buf.length : 0;
  }
  await b.close();
  console.log(`${jobs.length} images written${saved ? `; existing files ${Math.round(saved / 1024)} KiB smaller` : ''}.`);
})();
