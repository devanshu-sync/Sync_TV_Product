// POST — clear the session cookie.
const auth = require('../_lib/auth');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return auth.send(res, 405, { error: 'Method not allowed.' });
  auth.clearSessionCookie(req, res);
  return auth.send(res, 200, { ok: true });
};
