// Email utility. Uses Nodemailer with SMTP settings from .env when configured.
// If SMTP is NOT configured, it falls back to printing the reset link in the
// terminal so the app stays fully usable locally without any email setup.
//
// One SMTP sender (SMTP_USER) is used to deliver reset emails to recipients on
// ANY provider (Gmail, Hotmail/Outlook, Yahoo, university, company, etc.).
const nodemailer = require('nodemailer');

let transporter = null;

// SMTP is considered configured only when the essential fields are present.
function smtpConfigured() {
  return Boolean(
    process.env.SMTP_HOST &&
      process.env.SMTP_PORT &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS
  );
}

// Build (once) and cache the Nodemailer transporter from .env.
function getTransporter() {
  if (transporter) return transporter;
  if (!smtpConfigured()) return null;

  const port = Number(process.env.SMTP_PORT);
  // `secure` is true for port 465 (implicit TLS). For 587/25 it's false and
  // STARTTLS is negotiated automatically. SMTP_SECURE can override explicitly.
  const secure =
    process.env.SMTP_SECURE !== undefined
      ? String(process.env.SMTP_SECURE).toLowerCase() === 'true'
      : port === 465;

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
  return transporter;
}

// The "From" address. Defaults to the authenticated SMTP user because many
// providers (Gmail, Outlook, Yahoo) reject a From that isn't the logged-in account.
function fromAddress() {
  return process.env.SMTP_FROM || process.env.SMTP_USER || 'Auth Portal <no-reply@example.com>';
}

// Optional startup check — logs whether email sending is ready. Non-fatal.
async function verifyTransport() {
  if (!smtpConfigured()) {
    console.log('[email] SMTP not configured — password reset links will be printed to this terminal (dev mode).');
    return false;
  }
  try {
    await getTransporter().verify();
    console.log(`[email] SMTP ready (${process.env.SMTP_HOST}:${process.env.SMTP_PORT}) — reset emails will be sent.`);
    return true;
  } catch (err) {
    console.error(`[email] SMTP configured but connection failed: ${err.message}`);
    console.error('[email] Reset links will be printed to the terminal until SMTP works.');
    return false;
  }
}

// Build the professional HTML + plain-text bodies for the reset email.
function buildResetMessage(resetLink) {
  const html = `
  <div style="background:#f5f6fa;padding:32px 0;font-family:Segoe UI,Arial,sans-serif;">
    <div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 6px 24px rgba(0,0,0,0.08);">
      <div style="background:#4f46e5;padding:22px 28px;color:#fff;">
        <h1 style="margin:0;font-size:20px;">Auth Portal</h1>
      </div>
      <div style="padding:28px;">
        <h2 style="margin:0 0 12px;font-size:19px;color:#1f2937;">Reset your password</h2>
        <p style="color:#374151;font-size:14px;line-height:1.6;margin:0 0 18px;">
          We received a request to reset the password for your Auth Portal account.
          Click the button below to choose a new password. This link is valid for
          <strong>15 minutes</strong>.
        </p>
        <p style="text-align:center;margin:26px 0;">
          <a href="${resetLink}"
             style="background:#4f46e5;color:#ffffff;padding:13px 26px;border-radius:8px;
                    text-decoration:none;font-weight:600;font-size:15px;display:inline-block;">
            Reset Password
          </a>
        </p>
        <p style="color:#6b7280;font-size:13px;line-height:1.6;margin:0 0 6px;">
          If the button doesn't work, copy and paste this link into your browser:
        </p>
        <p style="word-break:break-all;font-size:13px;margin:0 0 18px;">
          <a href="${resetLink}" style="color:#4f46e5;">${resetLink}</a>
        </p>
        <hr style="border:none;border-top:1px solid #e5e7eb;margin:18px 0;" />
        <p style="color:#9ca3af;font-size:12px;line-height:1.6;margin:0;">
          If you did not request a password reset, you can safely ignore this email —
          your password will remain unchanged.
        </p>
      </div>
    </div>
  </div>`;

  const text = [
    'Reset your Auth Portal password',
    '',
    'We received a request to reset the password for your Auth Portal account.',
    'Open the link below to choose a new password (valid for 15 minutes):',
    '',
    resetLink,
    '',
    'If you did not request this, you can safely ignore this email.',
  ].join('\n');

  return { html, text };
}

/**
 * Send a password reset email, or print the link to the terminal in dev.
 * @param {string} to - recipient email (any provider)
 * @param {string} resetLink - full reset URL with token
 * @returns {{ delivered: boolean, dev: boolean }}
 */
async function sendResetEmail(to, resetLink) {
  const tx = getTransporter();

  if (!tx) {
    // Development fallback — no SMTP configured.
    console.log('\n========== PASSWORD RESET (DEV MODE) ==========');
    console.log(`To: ${to}`);
    console.log('Reset link (valid 15 minutes):');
    console.log(resetLink);
    console.log('===============================================\n');
    return { delivered: false, dev: true };
  }

  const { html, text } = buildResetMessage(resetLink);

  await tx.sendMail({
    from: fromAddress(),
    to,
    subject: 'Reset your Auth Portal password',
    text,
    html,
  });

  console.log(`[email] Password reset email sent to ${to}`);
  return { delivered: true, dev: false };
}

module.exports = { sendResetEmail, smtpConfigured, verifyTransport };
