// Local preview: serves SyncMedia-website4/ and runs api/**/*.js the way Vercel does.
//   node scripts/dev-server.js [port]
// Reads GOOGLE_CLIENT_ID / AUTH_SECRET / AUTH_ALLOWED_DOMAINS from .env.local if present.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const SITE = path.join(ROOT, 'SyncMedia-website4');
const PORT = +process.argv[2] || 8765;

const envFile = path.join(ROOT, '.env.local');
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.mp4': 'video/mp4', '.ico': 'image/x-icon',
};

function serveFile(req, res, file) {
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.statusCode = 404; return res.end('Not found'); }
    const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
    const range = req.headers.range && /bytes=(\d*)-(\d*)/.exec(req.headers.range);
    if (range) { // videos need range requests to seek
      const start = range[1] ? +range[1] : 0, end = range[2] ? +range[2] : st.size - 1;
      res.writeHead(206, { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Content-Length': end - start + 1 });
      return fs.createReadStream(file, { start, end }).pipe(res);
    }
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': st.size, 'Accept-Ranges': 'bytes' });
    fs.createReadStream(file).pipe(res);
  });
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const p = decodeURIComponent(url.pathname);

  if (p.startsWith('/api/')) {
    const file = path.join(ROOT, p + '.js');
    if (!file.startsWith(path.join(ROOT, 'api') + path.sep) || p.includes('/_') || !fs.existsSync(file)) {
      res.statusCode = 404; return res.end('Not found');
    }
    try {
      delete require.cache[require.resolve(file)];
      await require(file)(req, res);
    } catch (e) {
      console.error(e);
      if (!res.headersSent) { res.statusCode = 500; res.end('Server error'); }
    }
    return;
  }

  let file = path.join(SITE, p);
  if (!file.startsWith(SITE)) { res.statusCode = 403; return res.end('Forbidden'); }
  if (p.endsWith('/')) file = path.join(file, 'index.html');
  serveFile(req, res, file);
}).listen(PORT, () => console.log(`SyncMedia dev server on http://localhost:${PORT}`));
