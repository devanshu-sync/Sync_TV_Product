// POST — local-only sign-in bypass for when no Google client ID is set up.
// Refuses on every Vercel deployment (preview and production).
const auth = require('../_lib/auth');

module.exports = async function handler(req, res) {
  if (auth.IS_DEPLOYED) return auth.send(res, 403, { error: 'Dev login is disabled on deployed sites.' });
  if (req.method !== 'POST') return auth.send(res, 405, { error: 'Method not allowed.' });
  const session = {
    email: 'dev@localhost',
    name: 'Dev User',
    sub: 'dev-local',
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7,
  };
  auth.setSessionCookie(req, res, session);
  return auth.send(res, 200, { user: auth.publicUser(session) });
};
