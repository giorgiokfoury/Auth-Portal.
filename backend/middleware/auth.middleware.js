// Authentication middleware. Accepts the JWT from EITHER:
//   1. the httpOnly cookie  (used by the web frontend), or
//   2. an "Authorization: Bearer <token>" header (used by the mobile app).
// This keeps the web app working unchanged while adding stateless mobile auth.
const { verifyJwt } = require('../utils/token');

function requireAuth(req, res, next) {
  const cookieName = process.env.COOKIE_NAME || 'auth_token';

  // Prefer the Bearer header (mobile), then fall back to the cookie (web).
  let token = null;
  const authHeader = req.headers.authorization || req.headers.Authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  }
  if (!token && req.cookies) {
    token = req.cookies[cookieName];
  }

  if (!token) {
    return res.status(401).json({ success: false, message: 'Not authenticated. Please log in.' });
  }

  try {
    const decoded = verifyJwt(token);
    req.user = { id: decoded.id, email: decoded.email };
    return next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Session expired or invalid. Please log in again.' });
  }
}

module.exports = { requireAuth };
