import { api, unwrap } from './api.js';

export const register = (details) => api.post('/auth/register', details).then(unwrap);
export const login = (credentials) => api.post('/auth/login', credentials).then(unwrap);
export const getCurrentUser = () => api.get('/auth/me').then(unwrap);
