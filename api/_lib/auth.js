// Google sign-in for the static site, ported from google-auth-bundle (src/lib/auth.ts).
// Session = one httpOnly cookie holding base64url(payload).hmac-sha256(payload). No database.
// Files under api/_lib are not routes on Vercel.
const { createHmac, timingSafeEqual } = require('node:crypto');

const AUTH_COOKIE = 'syncmedia_session';
const MAX_AGE = 60 * 60 * 24 * 7; // 7 days

// On Vercel (any deployment) the dev fallbacks below are switched off.
const IS_DEPLOYED = !!process.env.VERCEL;

function sessionSecret() {
  const s = process.env.AUTH_SECRET;
  if (s) return s;
  if (IS_DEPLOYED) throw new Error('AUTH_SECRET is not set.');
  return 'syncmedia-local-dev-secret';
}

function clientId() {
  return process.env.GOOGLE_CLIENT_ID || '';
}

function sign(payload) {
  return createHmac('sha256', sessionSecret()).update(payload).digest('base64url');
}

function encodeSession(session) {
  const payload = Buffer.from(JSON.stringify(session)).toString('base64url');
  return payload + '.' + sign(payload);
}

function decodeSession(value) {
  if (!value) return null;
  const [payload, signature] = value.split('.');
  if (!payload || !signature) return null;
  let expected;
  try { expected = Buffer.from(sign(payload)); } catch (e) { return null; }
  const actual = Buffer.from(signature);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
  try {
    const s = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!s.email || !s.sub || s.exp <= Math.floor(Date.now() / 1000)) return null;
    return s;
  } catch (e) {
    return null;
  }
}

function readCookie(req, name) {
  const header = req.headers.cookie || '';
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i !== -1 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return undefined;
}

function getSession(req) {
  return decodeSession(readCookie(req, AUTH_COOKIE));
}

function isHttps(req) {
  return IS_DEPLOYED || req.headers['x-forwarded-proto'] === 'https';
}

function setSessionCookie(req, res, session) {
  const parts = [
    AUTH_COOKIE + '=' + encodeSession(session),
    'Path=/', 'HttpOnly', 'SameSite=Lax', 'Max-Age=' + MAX_AGE,
  ];
  if (isHttps(req)) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(req, res) {
  const parts = [AUTH_COOKIE + '=', 'Path=/', 'HttpOnly', 'SameSite=Lax', 'Max-Age=0'];
  if (isHttps(req)) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

async function verifyGoogleCredential(credential) {
  const id = clientId();
  if (!id) throw new Error('Google client ID is not configured.');

  const r = await fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(credential), { cache: 'no-store' });
  const info = await r.json().catch(() => ({}));

  if (!r.ok || info.error) throw new Error('Google credential could not be verified.');
  if (info.aud !== id) throw new Error('Google credential was issued for a different client.');
  if (info.email_verified !== true && info.email_verified !== 'true') throw new Error('Google email is not verified.');
  if (!info.email || !info.sub) throw new Error('Google credential is missing required profile fields.');

  // Optional: limit sign-in to one or more email domains, e.g. AUTH_ALLOWED_DOMAINS=syncmedia.io
  const allowed = (process.env.AUTH_ALLOWED_DOMAINS || '').split(',').map((d) => d.trim().toLowerCase()).filter(Boolean);
  if (allowed.length && !allowed.includes(info.email.split('@')[1].toLowerCase())) {
    throw new Error('This Google account is not allowed to sign in.');
  }

  return {
    email: info.email,
    name: info.name || info.email,
    picture: info.picture,
    sub: info.sub,
    exp: Math.floor(Date.now() / 1000) + MAX_AGE,
  };
}

// --- tiny request/response helpers (work on Vercel and in scripts/dev-server.js) ---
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

function publicUser(s) {
  return s ? { email: s.email, name: s.name, picture: s.picture } : null;
}

module.exports = {
  AUTH_COOKIE, IS_DEPLOYED, clientId, getSession, setSessionCookie, clearSessionCookie,
  verifyGoogleCredential, readJson, send, publicUser,
};
