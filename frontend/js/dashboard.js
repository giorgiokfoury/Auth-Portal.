// Dashboard: loads the logged-in user and protects the page.
// - Not authenticated (401) -> redirect to login.
// - Any other error -> show a visible message (never leave the page blank).
// Wrapped in an IIFE so its top-level names don't collide with other scripts.
(() => {
  const V = window.validation;

  document.addEventListener('DOMContentLoaded', () => {
    loadDashboard();
  });

  async function loadDashboard() {
    const loadingEl = document.getElementById('dashboardLoading');
    if (loadingEl) loadingEl.style.display = 'block';
    V.hideAlert('pageAlert');

    try {
      const data = await window.api.get('/auth/me');
      renderDashboard(data.user);
      // Hide the status/loading area on success.
      const status = document.getElementById('dashboardStatus');
      if (status) status.style.display = 'none';
    } catch (err) {
      // 401 means not logged in -> go to login. Anything else stays on the page
      // with a clear, visible error message.
      if (err.status === 401) {
        window.location.href = 'login.html';
        return;
      }
      if (loadingEl) loadingEl.style.display = 'none';
      V.showAlert('pageAlert', err.message || 'Could not load your dashboard. Please try again.', 'error');
      console.error('[dashboard] load failed:', err);
    }
  }

  function renderDashboard(user) {
    const fmtDate = (d) => {
      if (!d) return '—';
      const date = new Date(d);
      return Number.isNaN(date.getTime())
        ? '—'
        : date.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
    };

    setText('welcomeName', user.fullName);
    setText('userFullName', user.fullName);
    setText('userEmail', user.email);
    setText('userPhone', `${user.phoneE164} (${user.country})`);
    setText('userCreated', fmtDate(user.createdAt));

    const main = document.getElementById('dashboardMain');
    if (main) main.style.display = 'block';
  }

  function setText(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  }
})();
