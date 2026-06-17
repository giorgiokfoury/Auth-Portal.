// Central API helper. All requests include credentials so the httpOnly auth
// cookie is sent/received. Returns parsed JSON and throws an ApiError on failure.

// The backend runs on port 5001 at /api. We build the base URL using the SAME
// host the page is served from (localhost vs 127.0.0.1). This is important:
// `localhost` and `127.0.0.1` are different "sites" to the browser, and a
// SameSite=Lax auth cookie is only sent on same-site requests. Matching the
// host keeps the request same-site so the auth cookie is actually sent.
const API_PORT = 5001;
const API_HOST = window.location.hostname || 'localhost'; // 'localhost' or '127.0.0.1'
const API_BASE = `http://${API_HOST}:${API_PORT}/api`;

class ApiError extends Error {
  constructor(message, status, errors) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors || {};
  }
}

async function apiRequest(path, { method = 'GET', body } = {}) {
  const options = {
    method,
    credentials: 'include', // send/receive cookies
    headers: { 'Content-Type': 'application/json' },
  };
  if (body !== undefined) options.body = JSON.stringify(body);

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, options);
  } catch (networkErr) {
    // Network/CORS failure (server down, wrong port, blocked request).
    throw new ApiError(
      `Cannot reach the server at ${API_BASE}. Make sure the backend is running on port ${API_PORT}.`,
      0,
      {}
    );
  }

  let data = {};
  try {
    data = await res.json();
  } catch (_) {
    // non-JSON response
  }

  if (!res.ok || data.success === false) {
    throw new ApiError(data.message || 'Request failed', res.status, data.errors || {});
  }
  return data;
}

const api = {
  get: (path) => apiRequest(path, { method: 'GET' }),
  post: (path, body) => apiRequest(path, { method: 'POST', body }),
  put: (path, body) => apiRequest(path, { method: 'PUT', body }),
  del: (path) => apiRequest(path, { method: 'DELETE' }),
};

// Expose globally for the page scripts.
window.api = api;
window.ApiError = ApiError;
window.API_BASE = API_BASE;
