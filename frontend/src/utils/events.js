// Mirrors MAX_TICKETS_PER_BOOKING in backend/src/validators/booking.validator.js.
export const MAX_TICKETS_PER_BOOKING = 10;

export const isPastEvent = (event) => new Date(event.date) <= new Date();
export const isSoldOut = (event) => event.availableSeats === 0;
export const seatsSold = (event) => event.totalSeats - event.availableSeats;

// Only claimed once tickets have actually been booked and few seats remain, so a small
// event that has not sold anything is never labelled "selling fast".
export function isSellingFast(event) {
  if (isSoldOut(event) || seatsSold(event) === 0) return false;
  return event.availableSeats <= 10 || event.availableSeats / event.totalSeats <= 0.15;
}

export function availabilityLabel(event) {
  if (isPastEvent(event)) return 'Event ended';
  if (isSoldOut(event)) return 'Sold out';
  if (event.availableSeats === 1) return 'Only 1 seat left';
  if (isSellingFast(event)) return `Only ${event.availableSeats} seats left`;
  return `${event.availableSeats} seats left`;
}

// Most popular first (tickets sold), then soonest.
export function byPopularity(a, b) {
  return seatsSold(b) - seatsSold(a) || new Date(a.date) - new Date(b.date);
}

// Requests a smaller rendition from image CDNs that support it (Unsplash), so cards
// do not download full-size cover photos. Other URLs are returned unchanged.
export function imageVariant(url, width) {
  if (!url) return url;
  try {
    const parsed = new URL(url);
    if (parsed.hostname === 'images.unsplash.com') {
      parsed.searchParams.set('w', String(width));
      return parsed.toString();
    }
  } catch {
    // Not a valid absolute URL; let the browser handle it as-is.
  }
  return url;
}
