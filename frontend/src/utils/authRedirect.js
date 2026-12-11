import { MAX_TICKETS_PER_BOOKING } from './events.js';

const AUTH_PAGES = ['/login', '/register'];

// Router state for a trip to /login: where to come back to, plus optional state for
// that page (e.g. the ticket quantity chosen before "Log in to book").
export function loginRedirectState(location, returnState) {
  return { from: `${location.pathname}${location.search}`, ...(returnState && { returnState }) };
}

const HOME = { to: '/', state: undefined };

// Where to go once signed in. Only paths inside the app are accepted, so router state
// can never send the user to another site. `fallback` is used when there is no valid
// page to return to (registration passes the Gather Match onboarding here).
export function getReturnTo(state, fallback = HOME) {
  const from = state?.from;
  const isAppPath = typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') && !from.includes('\\');
  const pathname = isAppPath ? from.split(/[?#]/)[0] : '';

  if (!isAppPath || AUTH_PAGES.includes(pathname)) {
    return fallback;
  }
  return { to: from, state: state.returnState };
}

// The booking a visitor started before logging in. Only restores the quantity; the
// booking itself is never submitted until the user confirms it again.
export function readResumeBooking(state) {
  const quantity = state?.resumeBooking?.quantity;
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_TICKETS_PER_BOOKING) return null;
  return { quantity };
}
