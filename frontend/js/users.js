// Users CRUD page: list, create, edit, delete users (protected page).
// Wrapped in an IIFE so its top-level names don't collide with other scripts.
(() => {
const V = window.validation;

let editingId = null; // null = creating, number = editing

document.addEventListener('DOMContentLoaded', async () => {
  V.wirePasswordToggles();

  // Auth guard via /auth/me.
  try {
    await window.api.get('/auth/me');
  } catch (err) {
    if (err.status === 401) {
      window.location.href = 'login.html';
      return;
    }
    V.showAlert('pageAlert', err.message || 'Could not verify your session. Please try again.', 'error');
    console.error('[users] auth check failed:', err);
    return;
  }

  await V.loadCountries('country');
  await loadUsers();

  document.getElementById('addUserBtn').addEventListener('click', () => openModal());
  document.getElementById('modalClose').addEventListener('click', closeModal);
  document.getElementById('modalCancel').addEventListener('click', closeModal);
  document.getElementById('userModal').addEventListener('click', (e) => {
    if (e.target.id === 'userModal') closeModal();
  });

  document.getElementById('userForm').addEventListener('submit', onSubmit);
});

// ---------- Load + render ----------
async function loadUsers() {
  const tbody = document.getElementById('usersTbody');
  const empty = document.getElementById('usersEmpty');
  try {
    const data = await window.api.get('/users');
    const users = data.users || [];
    tbody.innerHTML = '';
    if (!users.length) {
      empty.style.display = 'block';
      return;
    }
    empty.style.display = 'none';
    users.forEach((u) => tbody.appendChild(renderRow(u)));
  } catch (err) {
    V.showAlert('pageAlert', err.message || 'Could not load users', 'error');
  }
}

function renderRow(u) {
  const tr = document.createElement('tr');

  const created = u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—';
  // Build cells safely (textContent) to avoid HTML injection.
  const cells = [u.id, u.fullName, u.email, `${u.phoneE164}`, u.country, created];
  cells.forEach((val) => {
    const td = document.createElement('td');
    td.textContent = val;
    tr.appendChild(td);
  });

  const actions = document.createElement('td');
  actions.className = 'table-actions';
  const editBtn = document.createElement('button');
  editBtn.className = 'btn btn-secondary btn-sm';
  editBtn.textContent = 'Edit';
  editBtn.addEventListener('click', () => openModal(u));
  const delBtn = document.createElement('button');
  delBtn.className = 'btn btn-danger btn-sm';
  delBtn.textContent = 'Delete';
  delBtn.addEventListener('click', () => deleteUser(u));
  actions.appendChild(editBtn);
  actions.appendChild(delBtn);
  tr.appendChild(actions);

  return tr;
}

// ---------- Modal (create / edit) ----------
function openModal(user) {
  const form = document.getElementById('userForm');
  V.clearAllErrors(form);
  V.hideAlert('modalAlert');
  form.reset();

  const pwHint = document.getElementById('passwordHint');

  if (user) {
    editingId = user.id;
    document.getElementById('modalTitle').textContent = 'Edit User';
    form.fullName.value = user.fullName;
    form.email.value = user.email;
    form.phoneNumber.value = user.phoneNumber;
    // select country by iso or name
    const sel = document.getElementById('country');
    Array.from(sel.options).forEach((o) => {
      if (o.dataset.name === user.country || o.value === user.country) o.selected = true;
    });
    pwHint.textContent = 'Leave blank to keep the current password.';
  } else {
    editingId = null;
    document.getElementById('modalTitle').textContent = 'Add User';
    pwHint.textContent = 'Required when creating a user.';
  }

  document.getElementById('userModal').classList.add('show');
}

function closeModal() {
  document.getElementById('userModal').classList.remove('show');
  editingId = null;
}

async function onSubmit(e) {
  e.preventDefault();
  const form = e.target;
  V.clearAllErrors(form);
  V.hideAlert('modalAlert');

  const fullName = form.fullName.value.trim();
  const email = form.email.value.trim();
  const country = V.selectedCountry('country');
  const phoneNumber = form.phoneNumber.value.trim();
  const password = form.password.value;

  let hasError = false;
  const set = (id, msg) => { if (msg) { V.showFieldError(id, msg); hasError = true; } };
  set('fullName', V.vFullName(fullName));
  set('email', V.vEmail(email));
  set('country', V.vCountry(country && country.iso));
  set('phoneNumber', V.vPhone(phoneNumber));
  // Password required only when creating.
  if (editingId === null) {
    set('password', V.vPassword(password));
  } else if (password) {
    set('password', V.vPassword(password));
  }
  if (hasError) return;

  const payload = {
    fullName, email,
    country: country.iso,
    countryCode: country.dialCode,
    phoneNumber,
  };
  if (password) {
    payload.password = password;
    payload.confirmPassword = password;
  }

  const btn = form.querySelector('button[type="submit"]');
  V.setLoading(btn, true);
  try {
    if (editingId === null) {
      await window.api.post('/users', payload);
      V.showAlert('pageAlert', 'User created successfully', 'success');
    } else {
      await window.api.put(`/users/${editingId}`, payload);
      V.showAlert('pageAlert', 'User updated successfully', 'success');
    }
    closeModal();
    await loadUsers();
  } catch (err) {
    V.applyServerErrors(err.errors);
    V.showAlert('modalAlert', err.message || 'Save failed', 'error');
  } finally {
    V.setLoading(btn, false);
  }
}

// ---------- Delete ----------
async function deleteUser(user) {
  if (!confirm(`Delete user "${user.fullName}" (${user.email})? This cannot be undone.`)) return;
  try {
    await window.api.del(`/users/${user.id}`);
    V.showAlert('pageAlert', 'User deleted successfully', 'success');
    await loadUsers();
  } catch (err) {
    V.showAlert('pageAlert', err.message || 'Delete failed', 'error');
  }
}
})();
