// The ONLY place that talks to the backend. Components call authApi / transactionApi, never fetch() directly.
const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const TIMEOUT_MS = 45000; // free hosting can take ~30s to wake up

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.status = status; // 0 = could not reach the server at all
  }
}

function getToken() {
  return localStorage.getItem('token');
}

// AuthContext registers a function here; we call it when the server says "your token is no longer valid"
let unauthorizedHandler = null;
export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

async function send(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (e) {
    throw new ApiError(
      e.name === 'AbortError'
        ? 'The server took too long to respond. Please try again.'
        : 'Cannot reach the server. Check your internet connection and try again.'
    );
  } finally {
    clearTimeout(timer);
  }

  // A 401 on a logged-in request means the token expired -> sign the user out gracefully
  if (res.status === 401 && auth && token && unauthorizedHandler) unauthorizedHandler();
  return res;
}

async function request(path, options) {
  const res = await send(path, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.message || 'Something went wrong', res.status);
  return data;
}

const toQuery = (params = {}) => {
  const qs = new URLSearchParams(params).toString();
  return qs ? `?${qs}` : '';
};

export const authApi = {
  register: (payload) => request('/auth/register', { method: 'POST', body: payload, auth: false }),
  login: (payload) => request('/auth/login', { method: 'POST', body: payload, auth: false }),
  me: () => request('/auth/me'),
  updateProfile: (payload) => request('/auth/me', { method: 'PUT', body: payload }),
  changePassword: (payload) => request('/auth/password', { method: 'PUT', body: payload }),
};

export const transactionApi = {
  list: (params) => request(`/transactions${toQuery(params)}`),
  create: (payload) => request('/transactions', { method: 'POST', body: payload }),
  update: (id, payload) => request(`/transactions/${id}`, { method: 'PUT', body: payload }),
  remove: (id) => request(`/transactions/${id}`, { method: 'DELETE' }),
  summary: (params) => request(`/transactions/summary${toQuery(params)}`),
  trends: (params) => request(`/transactions/trends${toQuery(params)}`),

  // Downloads a CSV: we fetch it as a "blob" and click a temporary link to save it
  async exportCsv(params) {
    const res = await send(`/transactions/export${toQuery(params)}`);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new ApiError(data.message || 'Export failed', res.status);
    }
    const url = URL.createObjectURL(await res.blob());
    const a = document.createElement('a');
    a.href = url;
    a.download = 'transactions.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
};

export { getToken };
