// Users CRUD controller. Demonstrates SELECT / INSERT / UPDATE / DELETE.
// All routes are protected by requireAuth. Password hashes are never returned.
const bcrypt = require('bcrypt');
const { pool } = require('../config/db');
const { validateUserPayload, trim, validatePassword } = require('../middleware/validators');
const { publicUser } = require('./auth.controller');

const BCRYPT_ROUNDS = 12;

// GET /api/users  -> list all users (SELECT)
async function listUsers(req, res, next) {
  try {
    const [rows] = await pool.execute(
      `SELECT id, full_name, email, phone_country, phone_country_code, phone_number,
              phone_number_e164, created_at, updated_at
         FROM users
        ORDER BY created_at DESC`
    );
    return res.json({ success: true, users: rows.map(publicUser) });
  } catch (err) {
    next(err);
  }
}

// POST /api/users -> create a user (INSERT). Password required.
async function createUser(req, res, next) {
  try {
    const { valid, errors, phone } = validateUserPayload(req.body, { requirePassword: true });
    if (!valid) {
      return res.status(422).json({ success: false, message: 'Validation failed', errors });
    }

    const fullName = trim(req.body.fullName);
    const email = trim(req.body.email).toLowerCase();
    const country = phone.country.name;
    const countryCode = phone.country.dialCode;
    const phoneNumber = trim(req.body.phoneNumber);
    const phoneE164 = phone.e164;

    const [existing] = await pool.execute(
      'SELECT id, email, phone_number_e164 FROM users WHERE email = ? OR phone_number_e164 = ? LIMIT 1',
      [email, phoneE164]
    );
    if (existing.length) {
      const fieldErrors = {};
      if (existing[0].email === email) fieldErrors.email = 'Email is already registered';
      if (existing[0].phone_number_e164 === phoneE164) fieldErrors.phoneNumber = 'Phone number is already registered';
      return res.status(409).json({ success: false, message: 'User already exists', errors: fieldErrors });
    }

    const passwordHash = await bcrypt.hash(req.body.password, BCRYPT_ROUNDS);

    const [result] = await pool.execute(
      `INSERT INTO users
        (full_name, email, phone_country, phone_country_code, phone_number, phone_number_e164, password_hash)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [fullName, email, country, countryCode, phoneNumber, phoneE164, passwordHash]
    );

    const [rows] = await pool.execute('SELECT * FROM users WHERE id = ? LIMIT 1', [result.insertId]);
    return res.status(201).json({ success: true, message: 'User created successfully', user: publicUser(rows[0]) });
  } catch (err) {
    next(err);
  }
}

// PUT /api/users/:id -> update a user (UPDATE). Password optional.
async function updateUser(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid user id' });
    }

    const [target] = await pool.execute('SELECT id FROM users WHERE id = ? LIMIT 1', [id]);
    if (!target.length) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Password optional on edit.
    const { valid, errors, phone } = validateUserPayload(req.body, { requirePassword: false });
    delete errors.confirmPassword; // confirm not required on admin edit
    // If a password was provided, validate it.
    const wantsPassword = typeof req.body.password === 'string' && req.body.password.length > 0;
    if (wantsPassword) {
      const pw = validatePassword(req.body.password);
      if (!pw.valid) errors.password = pw.errors.join('. ');
    } else {
      delete errors.password;
    }
    if (Object.keys(errors).length) {
      return res.status(422).json({ success: false, message: 'Validation failed', errors });
    }

    const fullName = trim(req.body.fullName);
    const email = trim(req.body.email).toLowerCase();
    const country = phone.country.name;
    const countryCode = phone.country.dialCode;
    const phoneNumber = trim(req.body.phoneNumber);
    const phoneE164 = phone.e164;

    const [conflicts] = await pool.execute(
      'SELECT id, email, phone_number_e164 FROM users WHERE (email = ? OR phone_number_e164 = ?) AND id <> ? LIMIT 1',
      [email, phoneE164, id]
    );
    if (conflicts.length) {
      const fieldErrors = {};
      if (conflicts[0].email === email) fieldErrors.email = 'Email is already used by another account';
      if (conflicts[0].phone_number_e164 === phoneE164) fieldErrors.phoneNumber = 'Phone number is already used by another account';
      return res.status(409).json({ success: false, message: 'Conflict', errors: fieldErrors });
    }

    if (wantsPassword) {
      const passwordHash = await bcrypt.hash(req.body.password, BCRYPT_ROUNDS);
      await pool.execute(
        `UPDATE users SET full_name = ?, email = ?, phone_country = ?, phone_country_code = ?,
            phone_number = ?, phone_number_e164 = ?, password_hash = ? WHERE id = ?`,
        [fullName, email, country, countryCode, phoneNumber, phoneE164, passwordHash, id]
      );
    } else {
      await pool.execute(
        `UPDATE users SET full_name = ?, email = ?, phone_country = ?, phone_country_code = ?,
            phone_number = ?, phone_number_e164 = ? WHERE id = ?`,
        [fullName, email, country, countryCode, phoneNumber, phoneE164, id]
      );
    }

    const [rows] = await pool.execute('SELECT * FROM users WHERE id = ? LIMIT 1', [id]);
    return res.json({ success: true, message: 'User updated successfully', user: publicUser(rows[0]) });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/users/:id -> delete a user (DELETE)
async function deleteUser(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid user id' });
    }

    // Prevent deleting your own logged-in account here (optional safety).
    if (id === req.user.id) {
      return res.status(400).json({ success: false, message: 'You cannot delete your own account while logged in' });
    }

    const [result] = await pool.execute('DELETE FROM users WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    return res.json({ success: true, message: 'User deleted successfully' });
  } catch (err) {
    next(err);
  }
}

module.exports = { listUsers, createUser, updateUser, deleteUser };
