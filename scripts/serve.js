// Local preview server for the static site (used by the Playwright tests and for manual checks).
// Serves files from the repo root and answers unknown paths with 404.html and status 404, like the
// production rewrite rule.   node scripts/serve.js [port]
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const port = +process.argv[2] || +process.env.PORT || 4173;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json', '.xml': 'application/xml', '.txt': 'text/plain', '.woff2': 'font/woff2' };
const PRIVATE = /^\/(\.|node_modules\/|marketing\/|api\/|scripts\/|tests\/|package(-lock)?\.json|README|amplify|vercel)/;
http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const file = path.join(root, path.normalize(p));
  const ok = file.startsWith(root) && !PRIVATE.test(p) && fs.existsSync(file) && fs.statSync(file).isFile();
  const target = ok ? file : path.join(root, '404.html');
  res.writeHead(ok ? 200 : 404, { 'Content-Type': TYPES[path.extname(target)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
  fs.createReadStream(target).pipe(res);
}).listen(port, () => console.log(`Preview on http://localhost:${port}`));
