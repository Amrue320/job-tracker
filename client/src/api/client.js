// One place for every API call. Adds the JSON headers and the JWT,
// and turns error responses into thrown Errors the UI can show.
const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const TOKEN_KEY = 'jt_token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

// AuthContext registers a callback here so a 401 anywhere logs the user out.
let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

async function request(path, { method = 'GET', body, signal } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`; // token is SENT here

  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError('Cannot reach the server. It may be waking up - try again in a few seconds.', 0);
  }

  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    // Expired/invalid token on a protected route -> log out
    if (res.status === 401 && token) onUnauthorized();
    throw new ApiError(data.error?.message || 'Request failed', res.status, data.error?.details);
  }
  return data;
}

export const api = {
  signup: (body) => request('/auth/signup', { method: 'POST', body }),
  login: (body) => request('/auth/login', { method: 'POST', body }),
  me: () => request('/auth/me'),

  listApplications: (params = {}, signal) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString();
    return request(`/applications${qs ? `?${qs}` : ''}`, { signal });
  },
  getStats: (signal) => request('/applications/stats', { signal }),
  getApplication: (id) => request(`/applications/${id}`),
  createApplication: (body) => request('/applications', { method: 'POST', body }),
  updateApplication: (id, body) => request(`/applications/${id}`, { method: 'PUT', body }),
  deleteApplication: (id) => request(`/applications/${id}`, { method: 'DELETE' }),
};

export const STATUSES = ['Wishlist', 'Applied', 'Interview', 'Offer', 'Rejected'];
