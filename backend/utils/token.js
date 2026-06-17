// Token helpers: JWT signing/verification and secure reset-token generation.
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

/**
 * Sign a JWT for an authenticated user.
 * @param {object} payload - e.g. { id, email }
 */
function signJwt(payload) {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });
}

/**
 * Verify a JWT. Throws if invalid/expired.
 */
function verifyJwt(token) {
  return jwt.verify(token, process.env.JWT_SECRET);
}

/**
 * Generate a secure random reset token.
 * Returns the raw token (sent to user) and its SHA-256 hash (stored in DB).
 */
function generateResetToken() {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashResetToken(rawToken);
  return { rawToken, tokenHash };
}

/**
 * Hash a reset token (SHA-256) so plaintext is never stored.
 */
function hashResetToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

/**
 * Build cookie options based on environment.
 */
function cookieOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd, // HTTPS only in production
    sameSite: isProd ? 'none' : 'lax',
    maxAge: 24 * 60 * 60 * 1000, // 1 day
    path: '/',
  };
}

module.exports = {
  signJwt,
  verifyJwt,
  generateResetToken,
  hashResetToken,
  cookieOptions,
};
