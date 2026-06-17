// Backend validation helpers. Backend validation is the source of truth even
// though the frontend also validates. Each helper returns a clean error string
// or null when valid. `collectErrors` builds a field->message error object.

const { validatePassword } = require('../utils/passwordRules');
const { validateAndFormatPhone } = require('../utils/phoneRules');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function trim(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function validateFullName(fullName) {
  const v = trim(fullName);
  if (!v) return 'Full name is required';
  if (v.length < 2) return 'Full name must be at least 2 characters';
  if (v.length > 120) return 'Full name is too long (max 120 characters)';
  return null;
}

function validateEmail(email) {
  const v = trim(email);
  if (!v) return 'Email is required';
  if (!EMAIL_REGEX.test(v)) return 'Please enter a valid email address';
  if (v.length > 255) return 'Email is too long';
  return null;
}

function validateCountry(country) {
  const v = trim(country);
  if (!v) return 'Country is required';
  return null;
}

/**
 * Validate the full signup/profile payload.
 * @param {object} data - { fullName, email, country, countryCode, phoneNumber, password, confirmPassword }
 * @param {object} options - { requirePassword: boolean }
 * @returns {{ valid, errors, phone }} where phone = { e164, country } when valid
 */
function validateUserPayload(data, options = {}) {
  const { requirePassword = true } = options;
  const errors = {};

  const nameErr = validateFullName(data.fullName);
  if (nameErr) errors.fullName = nameErr;

  const emailErr = validateEmail(data.email);
  if (emailErr) errors.email = emailErr;

  const countryErr = validateCountry(data.country);
  if (countryErr) errors.country = countryErr;

  // Phone (also validates against the selected country and returns E.164)
  let phone = null;
  if (!trim(data.phoneNumber)) {
    errors.phoneNumber = 'Phone number is required';
  } else if (!countryErr) {
    const result = validateAndFormatPhone(data.country, data.countryCode, data.phoneNumber);
    if (!result.valid) {
      errors.phoneNumber = result.error;
    } else {
      phone = { e164: result.e164, country: result.country };
    }
  }

  // Password
  const hasPassword = typeof data.password === 'string' && data.password.length > 0;
  if (requirePassword || hasPassword) {
    if (!hasPassword) {
      errors.password = 'Password is required';
    } else {
      const pw = validatePassword(data.password);
      if (!pw.valid) errors.password = pw.errors.join('. ');
    }

    // Confirm password (only enforce when confirmPassword was provided or password is required)
    if (data.confirmPassword !== undefined || requirePassword) {
      if (data.password !== data.confirmPassword) {
        errors.confirmPassword = 'Passwords do not match';
      }
    }
  }

  return { valid: Object.keys(errors).length === 0, errors, phone };
}

module.exports = {
  trim,
  validateFullName,
  validateEmail,
  validateCountry,
  validateUserPayload,
  validatePassword,
  EMAIL_REGEX,
};
