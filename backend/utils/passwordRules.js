// Reusable password validation. Single source of truth for password rules,
// used by signup, reset-password, profile update and the users CRUD endpoints.

const PASSWORD_RULES = [
  { test: (p) => p.length >= 8, message: 'Password must be at least 8 characters long' },
  { test: (p) => /[A-Z]/.test(p), message: 'Password must contain at least one uppercase letter' },
  { test: (p) => /[a-z]/.test(p), message: 'Password must contain at least one lowercase letter' },
  { test: (p) => /[0-9]/.test(p), message: 'Password must contain at least one number' },
  { test: (p) => /[^A-Za-z0-9]/.test(p), message: 'Password must contain at least one special character' },
];

/**
 * Validate a password against all rules.
 * @param {string} password
 * @returns {{ valid: boolean, errors: string[] }}
 */
function validatePassword(password) {
  const errors = [];
  if (typeof password !== 'string' || password.length === 0) {
    return { valid: false, errors: ['Password is required'] };
  }
  for (const rule of PASSWORD_RULES) {
    if (!rule.test(password)) errors.push(rule.message);
  }
  return { valid: errors.length === 0, errors };
}

module.exports = { validatePassword, PASSWORD_RULES };
