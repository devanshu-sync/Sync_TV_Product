// POST { credential } — verify a Google ID token and set the session cookie.
// Each attempt writes one line to the server log (Vercel → Project → Logs, filter "login"):
//   login ok: name@company.com "Full Name" · company.com · Jakarta, ID · Chrome on macOS
//   login failed: <reason> · Jakarta, ID · Chrome on macOS
const auth = require('../_lib/auth');

function header(req, name) {
  const v = req.headers[name];
  if (!v) return '';
  try { return decodeURIComponent(Array.isArray(v) ? v[0] : v); } catch (e) { return String(v); }
}

// Vercel adds the visitor's approximate location to every request.
function where(req) {
  return [header(req, 'x-vercel-ip-city'), header(req, 'x-vercel-ip-country')].filter(Boolean).join(', ') || 'unknown location';
}

function device(req) {
  const ua = header(req, 'user-agent');
  const browser = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Chrome\//.test(ua) ? 'Chrome'
    : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'other browser';
  const os = /iPhone|iPad/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Mac OS X/.test(ua) ? 'macOS'
    : /Windows/.test(ua) ? 'Windows' : /Linux/.test(ua) ? 'Linux' : 'other OS';
  return browser + ' on ' + os;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return auth.send(res, 405, { error: 'Method not allowed.' });
  try {
    const body = await auth.readJson(req);
    if (!body.credential) return auth.send(res, 400, { error: 'Missing Google credential.' });
    const session = await auth.verifyGoogleCredential(body.credential);
    auth.setSessionCookie(req, res, session);
    console.log('login ok: %s "%s" · %s · %s · %s', session.email, session.name, session.email.split('@')[1], where(req), device(req));
    return auth.send(res, 200, { user: auth.publicUser(session) });
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'Login failed.';
    console.log('login failed: %s · %s · %s', reason, where(req), device(req));
    return auth.send(res, 401, { error: reason });
  }
};
