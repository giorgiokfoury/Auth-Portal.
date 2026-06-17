// Centralized error handling + 404 handler. Returns clean JSON, never leaks
// stack traces, DB errors, secrets, or password/token hashes to the client.

function notFound(req, res, next) {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // Log full error server-side for debugging.
  console.error('[error]', err);

  // Handle known MySQL duplicate-entry errors gracefully.
  if (err && err.code === 'ER_DUP_ENTRY') {
    let message = 'A record with these details already exists.';
    if (err.sqlMessage && err.sqlMessage.includes('email')) message = 'Email is already registered.';
    if (err.sqlMessage && err.sqlMessage.includes('phone_number_e164')) message = 'Phone number is already registered.';
    return res.status(409).json({ success: false, message });
  }

  const status = err.status || 500;
  const message = status === 500 ? 'Something went wrong. Please try again.' : err.message;

  res.status(status).json({ success: false, message });
}

module.exports = { notFound, errorHandler };
