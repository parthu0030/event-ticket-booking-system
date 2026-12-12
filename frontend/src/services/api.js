import axios from 'axios';

export const SESSION_EXPIRED_EVENT = 'gather:session-expired';

// The JWT lives in an HttpOnly cookie set by the API, so no script on the page can
// read it. The browser only keeps this harmless flag, which says that it signed in
// before: a visitor who never did is not sent to GET /auth/me on every page load.
const SESSION_HINT_KEY = 'gather.session';

export const sessionHint = {
  key: SESSION_HINT_KEY,
  exists: () => localStorage.getItem(SESSION_HINT_KEY) === '1',
  set: () => localStorage.setItem(SESSION_HINT_KEY, '1'),
  clear: () => localStorage.removeItem(SESSION_HINT_KEY),
};

// Earlier versions kept the JWT itself in localStorage. Remove any copy left behind.
localStorage.removeItem('gather.token');

// Shared HTTP client for the Gather API. Feature services build on this instance
// so the base URL, credentials and session handling live in one place.
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api',
  headers: { 'Content-Type': 'application/json' },
  // The free hosting plan stops the API after 15 minutes without traffic, and the first
  // request then waits about a minute while it starts again.
  timeout: 60_000,
  // Send the session cookie with every API request, including cross-origin ones.
  withCredentials: true,
});

// These answer 401 for wrong details, not because a session ended.
const CREDENTIAL_ENDPOINTS = new Set(['/auth/login', '/auth/register', '/auth/logout']);

// A 401 anywhere else means the session is no longer valid (expired, or the account
// was removed). The auth provider listens for this and signs the user out.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !CREDENTIAL_ENDPOINTS.has(error.config?.url)) {
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }
    return Promise.reject(error);
  },
);

// Every API response is { success, message, data }; services return `data`.
export const unwrap = (response) => response.data.data;
