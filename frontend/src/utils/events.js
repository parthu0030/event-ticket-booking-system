// Mirrors MAX_TICKETS_PER_BOOKING in backend/src/validators/booking.validator.js.
export const MAX_TICKETS_PER_BOOKING = 10;

export const isPastEvent = (event, now = new Date()) => new Date(event.date) <= now;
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

// Image CDNs that resize on request through a `w` parameter (Unsplash).
function isResizable(url) {
  try {
    return new URL(url).hostname === 'images.unsplash.com';
  } catch {
    return false; // Not a valid absolute URL.
  }
}

// Requests a smaller rendition from image CDNs that support it, so cards do not download
// full-size cover photos. Other URLs are returned unchanged.
export function imageVariant(url, width) {
  if (!url || !isResizable(url)) return url;
  const parsed = new URL(url);
  parsed.searchParams.set('w', String(width));
  return parsed.toString();
}

const SRCSET_WIDTHS = [320, 480, 640, 800, 960, 1280, 1800];

// A srcset for <img>, so the browser downloads the smallest rendition that looks sharp at
// the size the image is shown (with `sizes`). Only for hosts that resize on request.
export function imageSrcSet(url, maxWidth) {
  if (!url || !isResizable(url)) return undefined;
  return SRCSET_WIDTHS.filter((width) => width <= maxWidth)
    .map((width) => `${imageVariant(url, width)} ${width}w`)
    .join(', ');
}
