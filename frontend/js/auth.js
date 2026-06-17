// Auth page logic: signup, login, forgot-password, reset-password, logout.
// Each handler is wired only if the relevant form exists on the current page.
// Wrapped in an IIFE so its top-level names don't collide with other scripts.
(() => {
const V = window.validation;

document.addEventListener('DOMContentLoaded', () => {
  V.wirePasswordToggles();

  initSignup();
  initLogin();
  initForgot();
  initReset();
  initLogoutButtons();
});

// ---------- SIGNUP ----------
function initSignup() {
  const form = document.getElementById('signupForm');
  if (!form) return;

  V.loadCountries('country');
  V.wirePasswordHints('password', 'passwordHints');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    V.clearAllErrors(form);
    V.hideAlert('formAlert');

    const fullName = form.fullName.value.trim();
    const email = form.email.value.trim();
    const country = V.selectedCountry('country');
    const phoneNumber = form.phoneNumber.value.trim();
    const password = form.password.value;
    const confirmPassword = form.confirmPassword.value;

    // Frontend validation
    let hasError = false;
    const set = (id, msg) => { if (msg) { V.showFieldError(id, msg); hasError = true; } };
    set('fullName', V.vFullName(fullName));
    set('email', V.vEmail(email));
    set('country', V.vCountry(country && country.iso));
    set('phoneNumber', V.vPhone(phoneNumber));
    set('password', V.vPassword(password));
    set('confirmPassword', V.vConfirm(password, confirmPassword));
    if (hasError) return;

    const btn = form.querySelector('button[type="submit"]');
    V.setLoading(btn, true);
    try {
      await window.api.post('/auth/signup', {
        fullName, email,
        country: country.iso,
        countryCode: country.dialCode,
        phoneNumber,
        password, confirmPassword,
      });
      // Redirect to login with success message.
      window.location.href = 'login.html?signup=success';
    } catch (err) {
      V.applyServerErrors(err.errors);
      V.showAlert('formAlert', err.message || 'Signup failed', 'error');
    } finally {
      V.setLoading(btn, false);
    }
  });
}

// ---------- LOGIN ----------
function initLogin() {
  const form = document.getElementById('loginForm');
  if (!form) return;

  // Show success message after signup or password reset.
  if (V.getQueryParam('signup') === 'success') {
    V.showAlert('formAlert', 'Account created successfully. Please log in.', 'success');
  }
  if (V.getQueryParam('reset') === 'success') {
    V.showAlert('formAlert', 'Password reset successfully. Please log in.', 'success');
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    V.clearAllErrors(form);
    V.hideAlert('formAlert');

    const email = form.email.value.trim();
    const password = form.password.value;

    let hasError = false;
    if (V.vEmail(email)) { V.showFieldError('email', V.vEmail(email)); hasError = true; }
    if (!password) { V.showFieldError('password', 'Password is required'); hasError = true; }
    if (hasError) return;

    const btn = form.querySelector('button[type="submit"]');
    V.setLoading(btn, true);
    try {
      await window.api.post('/auth/login', { email, password });
      window.location.href = 'dashboard.html';
    } catch (err) {
      V.showAlert('formAlert', err.message || 'Login failed', 'error');
    } finally {
      V.setLoading(btn, false);
    }
  });
}

// ---------- FORGOT PASSWORD ----------
function initForgot() {
  const form = document.getElementById('forgotForm');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    V.clearAllErrors(form);
    V.hideAlert('formAlert');

    const email = form.email.value.trim();
    if (V.vEmail(email)) { V.showFieldError('email', V.vEmail(email)); return; }

    const btn = form.querySelector('button[type="submit"]');
    V.setLoading(btn, true);
    try {
      const data = await window.api.post('/auth/forgot-password', { email });
      V.showAlert('formAlert', data.message || 'If this email exists, a reset link has been sent.', 'success');
      form.reset();
    } catch (err) {
      V.showAlert('formAlert', err.message || 'Request failed', 'error');
    } finally {
      V.setLoading(btn, false);
    }
  });
}

// ---------- RESET PASSWORD ----------
function initReset() {
  const form = document.getElementById('resetForm');
  if (!form) return;

  V.wirePasswordHints('password', 'passwordHints');
  const token = V.getQueryParam('token');

  if (!token) {
    V.showAlert('formAlert', 'Invalid or missing reset token. Please request a new reset link.', 'error');
    form.querySelector('button[type="submit"]').disabled = true;
    return;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    V.clearAllErrors(form);
    V.hideAlert('formAlert');

    const password = form.password.value;
    const confirmPassword = form.confirmPassword.value;

    let hasError = false;
    if (V.vPassword(password)) { V.showFieldError('password', V.vPassword(password)); hasError = true; }
    if (V.vConfirm(password, confirmPassword)) { V.showFieldError('confirmPassword', V.vConfirm(password, confirmPassword)); hasError = true; }
    if (hasError) return;

    const btn = form.querySelector('button[type="submit"]');
    V.setLoading(btn, true);
    try {
      await window.api.post('/auth/reset-password', { token, password, confirmPassword });
      window.location.href = 'login.html?reset=success';
    } catch (err) {
      V.applyServerErrors(err.errors);
      V.showAlert('formAlert', err.message || 'Reset failed', 'error');
    } finally {
      V.setLoading(btn, false);
    }
  });
}

// ---------- LOGOUT ----------
function initLogoutButtons() {
  document.querySelectorAll('[data-logout]').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      try {
        await window.api.post('/auth/logout');
      } catch (_) {
        /* ignore */
      }
      window.location.href = 'login.html';
    });
  });
}
})();
