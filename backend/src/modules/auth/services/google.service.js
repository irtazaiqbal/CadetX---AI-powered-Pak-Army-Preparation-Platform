const { OAuth2Client } = require('google-auth-library');
const HttpError = require('../../../shared/utils/httpError');

let client;

// Only accept Google's own image host, over HTTPS, and ask for a 256px version (sharp on large avatars).
function safePicture(url) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' || !parsed.hostname.endsWith('.googleusercontent.com')) return null;
    return parsed.href.replace(/=s\d+(-c)?$/, '=s256-c').slice(0, 500);
  } catch (_) {
    return null;
  }
}

// Verifies a Google Identity Services ID token (the "credential" the button returns).
// Checks Google's signature, expiry, issuer and that the token was issued for OUR client id (audience).
// The email is only trusted from this verified token, never from the request body.
async function verifyGoogleCredential(credential) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) throw new HttpError(503, 'Google sign-in is not configured on the server.');
  if (!client) client = new OAuth2Client(clientId);

  let payload;
  try {
    const ticket = await client.verifyIdToken({ idToken: credential, audience: clientId });
    payload = ticket.getPayload();
  } catch (_) {
    throw new HttpError(401, 'Google sign-in failed. Please try again.');
  }

  if (!payload?.sub || !payload.email || payload.email_verified !== true) {
    throw new HttpError(401, 'Your Google account email is not verified.');
  }

  return {
    picture: safePicture(payload.picture),
    googleId: payload.sub,
    email: payload.email.toLowerCase(),
    name: (payload.name || payload.email.split('@')[0]).trim().slice(0, 80)
  };
}

module.exports = { verifyGoogleCredential };
