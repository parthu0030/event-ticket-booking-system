import { api, unwrap } from './api.js';

// Drops empty values so the API only receives the filters that are actually set.
function cleanParams(params) {
  return Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== ''),
  );
}

export const listEvents = ({ includePast = false } = {}) =>
  api.get('/events', { params: includePast ? { includePast: true } : {} }).then(unwrap);

export const searchEvents = (filters) =>
  api.get('/events/search', { params: cleanParams(filters) }).then(unwrap);

export const listCities = () => api.get('/events/cities').then(unwrap);
export const getEvent = (id) => api.get(`/events/${id}`).then(unwrap);

// Gather Match: upcoming events ranked for the signed-in user (needs a session).
export const getRecommendations = () => api.get('/events/recommendations').then(unwrap);

// Admin
export const createEvent = (event) => api.post('/events', event).then(unwrap);
export const updateEvent = (id, changes) => api.put(`/events/${id}`, changes).then(unwrap);
export const deleteEvent = (id) => api.delete(`/events/${id}`).then(unwrap);
export const addSeats = (id, seats) => api.post(`/events/${id}/add-seats`, { seats }).then(unwrap);
