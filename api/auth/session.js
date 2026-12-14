// GET — who is signed in, plus what the login page needs (the public Google client ID,
// and whether the local dev bypass is available). The static pages call this on load.
const auth = require('../_lib/auth');

module.exports = async function handler(req, res) {
  return auth.send(res, 200, {
    user: auth.publicUser(auth.getSession(req)),
    clientId: auth.clientId() || null,
    devLogin: !auth.IS_DEPLOYED,
  });
};
