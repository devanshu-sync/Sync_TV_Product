// Serves SyncMedia-website4/ and runs api/**/*.js the way Vercel does: for local preview, and in the
// Docker image (see Dockerfile). A bad request must never stop the process.
//   node scripts/dev-server.js [port]
// Reads the mail settings (.env.example) from .env.local if present.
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

function stream(res, body) {
  body.on('error', (e) => { console.error(e.message); res.destroy(); });
  res.on('close', () => body.destroy()); // the visitor left before the end
  body.pipe(res);
}

function serveFile(req, res, file) {
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.statusCode = 404; return res.end('Not found'); }
    const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
    const range = req.headers.range && /bytes=(\d*)-(\d*)/.exec(req.headers.range);
    if (range) { // videos need range requests to seek
      // "a-b", "a-" (from a to the end) or "-n" (the last n bytes)
      const start = range[1] ? +range[1] : Math.max(0, st.size - (+range[2] || 0));
      const end = range[1] && range[2] ? Math.min(+range[2], st.size - 1) : st.size - 1;
      if (start > end) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); return res.end(); }
      res.writeHead(206, { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Content-Length': end - start + 1 });
      return stream(res, fs.createReadStream(file, { start, end }));
    }
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': st.size, 'Accept-Ranges': 'bytes' });
    stream(res, fs.createReadStream(file));
  });
}

http.createServer(async (req, res) => {
  let p;
  try { p = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch (e) { p = '\0'; }
  if (p.includes('\0')) { res.statusCode = 400; return res.end('Bad request'); }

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
  if (!file.startsWith(SITE + path.sep)) { res.statusCode = 403; return res.end('Forbidden'); }
  if (p.endsWith('/')) file = path.join(file, 'index.html');
  serveFile(req, res, file);
}).listen(PORT, () => console.log(`SyncMedia dev server on http://localhost:${PORT}`));

// `docker stop` sends SIGTERM; without this it waits 10 s and kills the process
process.on('SIGTERM', () => process.exit(0));
