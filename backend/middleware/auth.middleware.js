// Authentication middleware. Reads the JWT from the httpOnly cookie,
// verifies it, and attaches the user to req.user. Rejects otherwise.
const { verifyJwt } = require('../utils/token');

function requireAuth(req, res, next) {
  const cookieName = process.env.COOKIE_NAME || 'auth_token';
  const token = req.cookies && req.cookies[cookieName];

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
