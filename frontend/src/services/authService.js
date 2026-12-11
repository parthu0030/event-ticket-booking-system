import { api, unwrap } from './api.js';

// The API sets the session cookie on register and login. It also returns the token for
// non-browser clients; the web app ignores it and never stores it.
const userOnly = (data) => data.user;

export const register = (details) => api.post('/auth/register', details).then(unwrap).then(userOnly);
export const login = (credentials) => api.post('/auth/login', credentials).then(unwrap).then(userOnly);
export const logout = () => api.post('/auth/logout');
export const getCurrentUser = () => api.get('/auth/me').then(unwrap);
