import axios from 'axios';

// Shared HTTP client for the Gather API. Feature services (auth, events, bookings)
// build on this instance so the base URL and defaults live in one place.
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 10_000,
});
