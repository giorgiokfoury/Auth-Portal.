// Profile: load and update the logged-in user's profile (protected page).
// - Not authenticated (401) -> redirect to login.
// - Any other load error -> show a visible message and stop the loading state
//   (never leave the page stuck on "Loading profile…").
// Wrapped in an IIFE so its top-level names don't collide with other scripts.
(() => {
  const V = window.validation;

  document.addEventListener('DOMContentLoaded', () => {
    V.wirePasswordToggles();
    initProfile();
  });

  async function initProfile() {
    const form = document.getElementById('profileForm');
    const loadingEl = document.getElementById('profileLoading');

    // Load profile (also acts as auth guard).
    let user;
    try {
      const data = await window.api.get('/profile');
      user = data.user;
    } catch (err) {
      if (err.status === 401) {
        window.location.href = 'login.html';
        return;
      }
      // Other error: stop loading and show the message instead of hanging.
      if (loadingEl) loadingEl.textContent = '';
      V.showAlert('formAlert', err.message || 'Could not load your profile. Please try again.', 'error');
      console.error('[profile] load failed:', err);
      return;
    }

    // Populate countries then fill fields.
    try {
      await V.loadCountries('country', user.country);
    } catch (err) {
      console.error('[profile] could not load countries:', err);
    }

    form.fullName.value = user.fullName;
    form.email.value = user.email;
    form.phoneNumber.value = user.phoneNumber;
    if (loadingEl) loadingEl.style.display = 'none';
    form.style.display = 'block';

    form.addEventListener('submit', (e) => onSubmit(e, form));
  }

  async function onSubmit(e, form) {
    e.preventDefault();
    V.clearAllErrors(form);
    V.hideAlert('formAlert');

    const fullName = form.fullName.value.trim();
    const email = form.email.value.trim();
    const country = V.selectedCountry('country');
    const phoneNumber = form.phoneNumber.value.trim();

    let hasError = false;
    const set = (id, msg) => { if (msg) { V.showFieldError(id, msg); hasError = true; } };
    set('fullName', V.vFullName(fullName));
    set('email', V.vEmail(email));
    set('country', V.vCountry(country && country.iso));
    set('phoneNumber', V.vPhone(phoneNumber));
    if (hasError) return;

    const btn = form.querySelector('button[type="submit"]');
    V.setLoading(btn, true);
    try {
      const data = await window.api.put('/profile', {
        fullName, email,
        country: country.iso,
        countryCode: country.dialCode,
        phoneNumber,
      });
      V.showAlert('formAlert', data.message || 'Profile updated successfully', 'success');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (err.status === 401) {
        window.location.href = 'login.html';
        return;
      }
      V.applyServerErrors(err.errors);
      V.showAlert('formAlert', err.message || 'Update failed', 'error');
      console.error('[profile] update failed:', err);
    } finally {
      V.setLoading(btn, false);
    }
  }
})();
