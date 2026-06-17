// Frontend validation helpers + UI helpers for showing errors, alerts, spinners.
// Backend remains the source of truth; this gives users fast inline feedback.

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ---- Pure validators (return error string or null) ----
function vFullName(value) {
  const v = (value || '').trim();
  if (!v) return 'Full name is required';
  if (v.length < 2) return 'Full name must be at least 2 characters';
  return null;
}

function vEmail(value) {
  const v = (value || '').trim();
  if (!v) return 'Email is required';
  if (!EMAIL_REGEX.test(v)) return 'Please enter a valid email address';
  return null;
}

function vCountry(value) {
  if (!(value || '').trim()) return 'Country is required';
  return null;
}

function vPhone(value) {
  const v = (value || '').trim();
  if (!v) return 'Phone number is required';
  if (/[A-Za-z]/.test(v)) return 'Phone number must not contain letters';
  if (!/^[+0-9\s\-().]+$/.test(v)) return 'Phone number contains invalid characters';
  if (v.replace(/[^0-9]/g, '').length < 5) return 'Phone number is too short';
  return null;
}

// Returns array of unmet rule keys. Empty array = valid password.
function passwordChecks(value) {
  const v = value || '';
  return {
    length: v.length >= 8,
    upper: /[A-Z]/.test(v),
    lower: /[a-z]/.test(v),
    number: /[0-9]/.test(v),
    special: /[^A-Za-z0-9]/.test(v),
  };
}

function vPassword(value) {
  const c = passwordChecks(value);
  if (!value) return 'Password is required';
  if (!c.length) return 'Password must be at least 8 characters';
  if (!c.upper) return 'Password must contain an uppercase letter';
  if (!c.lower) return 'Password must contain a lowercase letter';
  if (!c.number) return 'Password must contain a number';
  if (!c.special) return 'Password must contain a special character';
  return null;
}

function vConfirm(password, confirm) {
  if (!confirm) return 'Please confirm your password';
  if (password !== confirm) return 'Passwords do not match';
  return null;
}

// ---- UI helpers ----

// Show an error for a field. fieldId matches the input id; error element id is `${fieldId}-error`.
function showFieldError(fieldId, message) {
  const input = document.getElementById(fieldId);
  const errEl = document.getElementById(`${fieldId}-error`);
  if (input) input.classList.add('invalid');
  if (errEl) errEl.textContent = message || '';
}

function clearFieldError(fieldId) {
  const input = document.getElementById(fieldId);
  const errEl = document.getElementById(`${fieldId}-error`);
  if (input) input.classList.remove('invalid');
  if (errEl) errEl.textContent = '';
}

function clearAllErrors(formEl) {
  formEl.querySelectorAll('.field-error').forEach((el) => (el.textContent = ''));
  formEl.querySelectorAll('.invalid').forEach((el) => el.classList.remove('invalid'));
}

// Map a backend errors object {field: msg} onto the form fields.
function applyServerErrors(errors) {
  if (!errors) return;
  Object.entries(errors).forEach(([field, msg]) => showFieldError(field, msg));
}

function showAlert(elId, message, type = 'error') {
  const el = document.getElementById(elId);
  if (!el) return;
  el.textContent = message;
  el.className = `alert show alert-${type}`;
}

function hideAlert(elId) {
  const el = document.getElementById(elId);
  if (el) el.className = 'alert';
}

// Button loading state
function setLoading(btn, loading) {
  if (!btn) return;
  btn.disabled = loading;
  btn.classList.toggle('loading', loading);
}

// Password visibility toggle wiring
function wirePasswordToggles() {
  document.querySelectorAll('.toggle-password').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.target);
      if (!target) return;
      const show = target.type === 'password';
      target.type = show ? 'text' : 'password';
      btn.textContent = show ? 'Hide' : 'Show';
    });
  });
}

// Live password hints (expects a <ul> with <li data-rule="length"> etc.)
function wirePasswordHints(inputId, listId) {
  const input = document.getElementById(inputId);
  const list = document.getElementById(listId);
  if (!input || !list) return;
  const update = () => {
    const c = passwordChecks(input.value);
    list.querySelectorAll('li[data-rule]').forEach((li) => {
      li.classList.toggle('ok', !!c[li.dataset.rule]);
    });
  };
  input.addEventListener('input', update);
  update();
}

// Read a query param from the URL
function getQueryParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

// Load supported countries from the backend into a <select>.
// Each option value is the ISO code; data-dial holds the calling code.
async function loadCountries(selectId, selectedIso) {
  const select = document.getElementById(selectId);
  if (!select) return;
  try {
    const data = await window.api.get('/countries');
    select.innerHTML = '<option value="">Select country…</option>';
    data.countries.forEach((c) => {
      const opt = document.createElement('option');
      opt.value = c.iso;
      opt.dataset.dial = c.dialCode;
      opt.dataset.name = c.name;
      opt.textContent = `${c.name} (${c.dialCode})`;
      if (selectedIso && (selectedIso === c.iso || selectedIso === c.name)) opt.selected = true;
      select.appendChild(opt);
    });
  } catch (err) {
    select.innerHTML = '<option value="">Could not load countries</option>';
  }
}

// Helper to get {iso, dialCode, name} from a country <select>.
function selectedCountry(selectId) {
  const select = document.getElementById(selectId);
  if (!select || !select.value) return null;
  const opt = select.options[select.selectedIndex];
  return { iso: select.value, dialCode: opt.dataset.dial, name: opt.dataset.name };
}

// Expose globally
window.validation = {
  vFullName, vEmail, vCountry, vPhone, vPassword, vConfirm, passwordChecks,
  showFieldError, clearFieldError, clearAllErrors, applyServerErrors,
  showAlert, hideAlert, setLoading, wirePasswordToggles, wirePasswordHints, getQueryParam,
  loadCountries, selectedCountry,
};
