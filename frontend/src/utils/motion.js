// Motion helpers shared by the scroll manager, scroll reveals, dialogs and animated numbers.
// The timing values match the CSS motion tokens in index.css (--ease-out-expo and the
// --duration-* variables), so animations started from JavaScript feel the same as CSS ones.

export const EASE_OUT_EXPO = 'cubic-bezier(0.16, 1, 0.3, 1)';
export const EASE_IN_QUART = 'cubic-bezier(0.5, 0, 0.75, 0)';
export const DURATION = { fast: 160, base: 240, slow: 480, page: 320, count: 900 };

// True when the visitor asked their system for less motion. Movement is then dropped and
// only functional changes (opacity, colour) remain. jsdom has no matchMedia.
export function prefersReducedMotion(win = globalThis.window) {
  return Boolean(win?.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

// Items whose tops are this close sit in one row of a grid.
const ROW_TOLERANCE_PX = 8;

// Stagger for items that come into view together: reading order (row by row, then left to
// right), `step` ms apart, at most `max` steps, so a long batch never keeps the last item
// waiting. `items` are bounding boxes ({ top, left }); the delays come back in the same order.
export function revealDelays(items, { step = 60, max = 6 } = {}) {
  const order = items
    .map((item, index) => ({ ...item, index }))
    .sort((a, b) => (Math.abs(a.top - b.top) <= ROW_TOLERANCE_PX ? a.left - b.left : a.top - b.top));
  const delays = new Array(items.length);
  order.forEach((item, position) => {
    delays[item.index] = Math.min(position, max) * step;
  });
  return delays;
}

// A malformed escape (#%E0) is used as written rather than throwing.
function decodeHash(fragment) {
  try {
    return decodeURIComponent(fragment);
  } catch {
    return fragment;
  }
}

// What to do with the window's scroll position after a navigation:
// - a hash that changes on the same page scrolls to that element, even when the router calls
//   it POP (a plain <a href="#id"> makes such an entry, under a key other entries share);
// - Back/Forward (POP) returns to where the visitor was on that page, if it is known;
// - a link with a hash scrolls to that element;
// - a new page starts at the top;
// - a change to the query string only (Explore's filters) leaves the page where it is.
// The first render (no previous pathname) leaves the browser's position alone.
export function scrollActionFor({ navigationType, pathname, previousPathname, hash, previousHash, savedTop }) {
  const id = hash && hash.length > 1 ? decodeHash(hash.slice(1)) : '';
  if (id && pathname === previousPathname && hash !== previousHash) return { type: 'hash', id };
  if (navigationType === 'POP' && typeof savedTop === 'number') return { type: 'restore', top: savedTop };
  if (previousPathname === undefined) return { type: 'none' };
  if (id) return { type: 'hash', id };
  if (pathname !== previousPathname) return { type: 'top' };
  return { type: 'none' };
}

// Fast start, gentle finish. easeOutExpo(1) is exactly 1.
export function easeOutExpo(progress) {
  if (progress <= 0) return 0;
  if (progress >= 1) return 1;
  return 1 - 2 ** (-10 * progress);
}

// The number shown `progress` (0 to 1) of the way through a count-up to `target`.
export function countUpValue(target, progress) {
  if (progress >= 1) return target;
  return Math.min(target, Math.round(target * easeOutExpo(progress)));
}
