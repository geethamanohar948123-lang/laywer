const crypto = require('crypto');

const FIVE_MINUTES_MS = 5 * 60 * 1000;

function getHmacSecret() {
  return process.env.SIGNED_URL_SECRET || 'legalconnect_v2_hmac_doc_secret_change_me';
}

/**
 * Generates a 5-minute HMAC-signed document view token bound to recordId, userId, and role.
 */
function generateSignedDocToken({ recordId, userId, role, ttlMs = FIVE_MINUTES_MS }) {
  const exp = Date.now() + ttlMs;
  const payload = Buffer.from(JSON.stringify({ recordId: String(recordId), userId: String(userId), role, exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', getHmacSecret()).update(payload).digest('base64url');
  return {
    token: `${payload}.${sig}`,
    expiresAt: new Date(exp).toISOString(),
  };
}

/**
 * Validates HMAC signature and expiration.
 */
function verifySignedDocToken(token) {
  if (!token || !token.includes('.')) {
    throw new Error('Malformed document token');
  }
  const [payload, sig] = token.split('.');
  const expectedSig = crypto.createHmac('sha256', getHmacSecret()).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    throw new Error('Invalid document token signature');
  }
  const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  if (!decoded.exp || Date.now() > decoded.exp) {
    throw new Error('Document view token has expired (5-minute TTL)');
  }
  return decoded;
}

module.exports = {
  generateSignedDocToken,
  verifySignedDocToken,
};
