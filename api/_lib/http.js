// Tiny request/response helpers (work on Vercel and in scripts/dev-server.js).
// Files under api/_lib are not routes on Vercel.
// Deployed = on Vercel or in the Docker image (NODE_ENV=production): there, a missing mail server
// is an error instead of a dry run.
const IS_DEPLOYED = !!process.env.VERCEL || process.env.NODE_ENV === 'production';

async function readJson(req) {
  if (req.body !== undefined) return typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const text = Buffer.concat(chunks).toString('utf8');
  return text ? JSON.parse(text) : {};
}

function send(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

module.exports = { IS_DEPLOYED, readJson, send };
