// Profile controller: view and update the logged-in user's profile.
const { pool } = require('../config/db');
const { validateUserPayload, trim } = require('../middleware/validators');
const { publicUser } = require('./auth.controller');

// GET /api/profile
async function getProfile(req, res, next) {
  try {
    const [rows] = await pool.execute('SELECT * FROM users WHERE id = ? LIMIT 1', [req.user.id]);
    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    return res.json({ success: true, user: publicUser(rows[0]) });
  } catch (err) {
    next(err);
  }
}

// PUT /api/profile
async function updateProfile(req, res, next) {
  try {
    // Password is not changed here, so it is optional / ignored.
    const { valid, errors, phone } = validateUserPayload(req.body, { requirePassword: false });
    // Remove password errors since profile update does not handle passwords.
    delete errors.password;
    delete errors.confirmPassword;
    if (Object.keys(errors).length) {
      return res.status(422).json({ success: false, message: 'Validation failed', errors });
    }

    const fullName = trim(req.body.fullName);
    const email = trim(req.body.email).toLowerCase();
    const country = phone.country.name;
    const countryCode = phone.country.dialCode;
    const phoneNumber = trim(req.body.phoneNumber);
    const phoneE164 = phone.e164;

    // Ensure email/phone are not used by ANOTHER user.
    const [conflicts] = await pool.execute(
      'SELECT id, email, phone_number_e164 FROM users WHERE (email = ? OR phone_number_e164 = ?) AND id <> ? LIMIT 1',
      [email, phoneE164, req.user.id]
    );
    if (conflicts.length) {
      const fieldErrors = {};
      if (conflicts[0].email === email) fieldErrors.email = 'Email is already used by another account';
      if (conflicts[0].phone_number_e164 === phoneE164) fieldErrors.phoneNumber = 'Phone number is already used by another account';
      return res.status(409).json({ success: false, message: 'Conflict', errors: fieldErrors });
    }

    // UPDATE
    await pool.execute(
      `UPDATE users
         SET full_name = ?, email = ?, phone_country = ?, phone_country_code = ?, phone_number = ?, phone_number_e164 = ?
       WHERE id = ?`,
      [fullName, email, country, countryCode, phoneNumber, phoneE164, req.user.id]
    );

    const [rows] = await pool.execute('SELECT * FROM users WHERE id = ? LIMIT 1', [req.user.id]);
    return res.json({ success: true, message: 'Profile updated successfully', user: publicUser(rows[0]) });
  } catch (err) {
    next(err);
  }
}

module.exports = { getProfile, updateProfile };
