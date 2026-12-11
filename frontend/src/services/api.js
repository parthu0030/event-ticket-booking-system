import axios from 'axios';

const TOKEN_KEY = 'gather.token';

export const SESSION_EXPIRED_EVENT = 'gather:session-expired';

// The JWT is kept in localStorage so a session survives page reloads.
export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

// Shared HTTP client for the Gather API. Feature services build on this instance
// so the base URL, auth header and session handling live in one place.
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 10_000,
});

api.interceptors.request.use((config) => {
  const token = tokenStorage.get();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// A 401 on a request that carried a token means the session is no longer valid
// (expired, or the user was removed). Clear it and let the auth provider react.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && error.config?.headers?.Authorization) {
      tokenStorage.clear();
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }
    return Promise.reject(error);
  },
);

// Every API response is { success, message, data }; services return `data`.
export const unwrap = (response) => response.data.data;
