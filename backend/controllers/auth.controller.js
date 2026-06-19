// Authentication controller: signup, login, logout, forgot/reset password, me.
const bcrypt = require('bcrypt');
const { pool } = require('../config/db');
const { validateUserPayload, validateEmail, validatePassword, trim } = require('../middleware/validators');
const { signJwt, cookieOptions, generateResetToken, hashResetToken } = require('../utils/token');
const { sendResetEmail } = require('../utils/email');

const BCRYPT_ROUNDS = 12;
const COOKIE_NAME = () => process.env.COOKIE_NAME || 'auth_token';

// Shape a DB row into a safe public user object (never expose hashes/tokens).
function publicUser(row) {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    country: row.phone_country,
    countryCode: row.phone_country_code,
    phoneNumber: row.phone_number,
    phoneE164: row.phone_number_e164,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// POST /api/auth/signup
async function signup(req, res, next) {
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

    // Uniqueness checks (SELECT) — friendly errors before INSERT.
    const [existing] = await pool.execute(
      'SELECT id, email, phone_number_e164 FROM users WHERE email = ? OR phone_number_e164 = ? LIMIT 1',
      [email, phoneE164]
    );
    if (existing.length) {
      const fieldErrors = {};
      if (existing[0].email === email) fieldErrors.email = 'Email is already registered';
      if (existing[0].phone_number_e164 === phoneE164) fieldErrors.phoneNumber = 'Phone number is already registered';
      return res.status(409).json({ success: false, message: 'Account already exists', errors: fieldErrors });
    }

    const passwordHash = await bcrypt.hash(req.body.password, BCRYPT_ROUNDS);

    // INSERT (parameterized / prepared statement)
    const [result] = await pool.execute(
      `INSERT INTO users
        (full_name, email, phone_country, phone_country_code, phone_number, phone_number_e164, password_hash)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [fullName, email, country, countryCode, phoneNumber, phoneE164, passwordHash]
    );

    // Issue a token so the mobile app can auto-login after signup.
    // The web frontend ignores `token`/`user` here and redirects to login.
    const token = signJwt({ id: result.insertId, email });
    const [rows] = await pool.execute('SELECT * FROM users WHERE id = ? LIMIT 1', [result.insertId]);

    return res.status(201).json({
      success: true,
      message: 'Account created successfully. Please log in.',
      user: rows.length ? publicUser(rows[0]) : undefined,
      token,
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/login
async function login(req, res, next) {
  try {
    const email = trim(req.body.email).toLowerCase();
    const password = req.body.password;
    const errors = {};
    if (!email) errors.email = 'Email is required';
    if (!password) errors.password = 'Password is required';
    if (Object.keys(errors).length) {
      return res.status(422).json({ success: false, message: 'Validation failed', errors });
    }

    // SELECT user by email
    const [rows] = await pool.execute('SELECT * FROM users WHERE email = ? LIMIT 1', [email]);

    // Generic message to avoid revealing which part was wrong.
    const invalid = () => res.status(401).json({ success: false, message: 'Invalid email or password' });

    if (!rows.length) return invalid();

    const user = rows[0];
    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) return invalid();

    // Create JWT + set httpOnly cookie (web). Also return the token in the body
    // so the mobile app can store it and send it as "Authorization: Bearer".
    const token = signJwt({ id: user.id, email: user.email });
    res.cookie(COOKIE_NAME(), token, cookieOptions());

    return res.json({
      success: true,
      message: 'Logged in successfully',
      user: publicUser(user),
      token, // used by mobile; harmlessly ignored by the web frontend
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/logout
async function logout(req, res) {
  res.clearCookie(COOKIE_NAME(), { ...cookieOptions(), maxAge: undefined });
  return res.json({ success: true, message: 'Logged out successfully' });
}

// GET /api/auth/me
async function me(req, res, next) {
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

// POST /api/auth/forgot-password
async function forgotPassword(req, res, next) {
  try {
    const email = trim(req.body.email).toLowerCase();
    const emailErr = validateEmail(email);

    // Always respond the same way to avoid revealing whether the email exists.
    const genericResponse = () =>
      res.json({ success: true, message: 'If this email exists, a reset link has been sent.' });

    if (emailErr) {
      // Still return generic message but with 200 to not leak existence.
      return genericResponse();
    }

    const [rows] = await pool.execute('SELECT id, email FROM users WHERE email = ? LIMIT 1', [email]);

    if (rows.length) {
      const { rawToken, tokenHash } = generateResetToken();
      const expires = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

      // UPDATE reset token + expiry
      await pool.execute(
        'UPDATE users SET reset_token_hash = ?, reset_token_expires = ? WHERE id = ?',
        [tokenHash, expires, rows[0].id]
      );

      const frontendUrl = process.env.FRONTEND_URL || 'http://127.0.0.1:5500';
      const resetLink = `${frontendUrl}/reset-password.html?token=${rawToken}`;

      // Send email (or print to terminal in dev).
      try {
        await sendResetEmail(rows[0].email, resetLink);
      } catch (mailErr) {
        console.error('[forgot-password] Email send failed, printing link instead:', mailErr.message);
        console.log(`[forgot-password] Reset link: ${resetLink}`);
      }
    }

    return genericResponse();
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/reset-password
async function resetPassword(req, res, next) {
  try {
    const token = trim(req.body.token);
    const password = req.body.password;
    const confirmPassword = req.body.confirmPassword;
    const errors = {};

    if (!token) errors.token = 'Reset token is required';

    const pw = validatePassword(password);
    if (!pw.valid) errors.password = pw.errors.join('. ');
    if (password !== confirmPassword) errors.confirmPassword = 'Passwords do not match';

    if (Object.keys(errors).length) {
      return res.status(422).json({ success: false, message: 'Validation failed', errors });
    }

    const tokenHash = hashResetToken(token);

    // Find user with this token that has not expired.
    const [rows] = await pool.execute(
      'SELECT id FROM users WHERE reset_token_hash = ? AND reset_token_expires > NOW() LIMIT 1',
      [tokenHash]
    );

    if (!rows.length) {
      return res.status(400).json({
        success: false,
        message: 'Reset link is invalid or has expired. Please request a new one.',
      });
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    // UPDATE password + clear reset token fields.
    await pool.execute(
      'UPDATE users SET password_hash = ?, reset_token_hash = NULL, reset_token_expires = NULL WHERE id = ?',
      [passwordHash, rows[0].id]
    );

    return res.json({ success: true, message: 'Password reset successfully. Please log in.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  signup,
  login,
  logout,
  me,
  forgotPassword,
  resetPassword,
  publicUser,
};
