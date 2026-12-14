// POST { credential } — verify a Google ID token and set the session cookie.
const auth = require('../_lib/auth');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return auth.send(res, 405, { error: 'Method not allowed.' });
  try {
    const body = await auth.readJson(req);
    if (!body.credential) return auth.send(res, 400, { error: 'Missing Google credential.' });
    const session = await auth.verifyGoogleCredential(body.credential);
    auth.setSessionCookie(req, res, session);
    return auth.send(res, 200, { user: auth.publicUser(session) });
  } catch (err) {
    return auth.send(res, 401, { error: err instanceof Error ? err.message : 'Login failed.' });
  }
};
