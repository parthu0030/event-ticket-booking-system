import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { countUpValue, easeOutExpo, prefersReducedMotion, revealDelays, scrollActionFor } from './motion.js';

describe('prefersReducedMotion', () => {
  const windowWith = (matches) => ({ matchMedia: (query) => ({ media: query, matches }) });

  it('follows the reduced-motion media query', () => {
    assert.equal(prefersReducedMotion(windowWith(true)), true);
    assert.equal(prefersReducedMotion(windowWith(false)), false);
  });

  // jsdom (component tests) and old browsers have no matchMedia.
  it('is false when matchMedia is missing', () => {
    assert.equal(prefersReducedMotion({}), false);
    assert.equal(prefersReducedMotion(undefined), false);
  });
});

describe('revealDelays', () => {
  it('staggers items in reading order: by row, then left to right', () => {
    const items = [
      { top: 400, left: 0 },
      { top: 100, left: 300 },
      { top: 100, left: 0 },
      { top: 400, left: 300 },
    ];
    assert.deepEqual(revealDelays(items, { step: 50 }), [100, 50, 0, 150]);
  });

  // Cards in one grid row can differ by a pixel or two (borders, rounding).
  it('treats tops within a few pixels as one row', () => {
    const items = [
      { top: 101, left: 300 },
      { top: 100, left: 0 },
    ];
    assert.deepEqual(revealDelays(items, { step: 50 }), [50, 0]);
  });

  // A long list revealed at once must not keep the last items waiting.
  it('caps the delay', () => {
    const items = Array.from({ length: 12 }, (_, index) => ({ top: index * 10, left: 0 }));
    const delays = revealDelays(items, { step: 60, max: 5 });
    assert.equal(Math.max(...delays), 300);
    assert.deepEqual(delays.slice(0, 6), [0, 60, 120, 180, 240, 300]);
  });

  it('returns nothing for nothing', () => {
    assert.deepEqual(revealDelays([]), []);
  });
});

describe('scrollActionFor', () => {
  const base = { navigationType: 'PUSH', pathname: '/events', previousPathname: '/', hash: '', savedTop: undefined };

  it('goes to the top of a newly opened page', () => {
    assert.deepEqual(scrollActionFor(base), { type: 'top' });
    assert.deepEqual(scrollActionFor({ ...base, navigationType: 'REPLACE' }), { type: 'top' });
  });

  // Explore keeps its filters in the query string; changing one must not jump to the top.
  it('stays put when only the query string changes', () => {
    assert.deepEqual(scrollActionFor({ ...base, previousPathname: '/events' }), { type: 'none' });
  });

  it('restores the saved position on Back and Forward', () => {
    assert.deepEqual(scrollActionFor({ ...base, navigationType: 'POP', savedTop: 1240 }), { type: 'restore', top: 1240 });
  });

  it('goes to the top on Back when no position was saved', () => {
    assert.deepEqual(scrollActionFor({ ...base, navigationType: 'POP' }), { type: 'top' });
  });

  it('scrolls to the element a hash names', () => {
    assert.deepEqual(scrollActionFor({ ...base, hash: '#upcoming-events' }), { type: 'hash', id: 'upcoming-events' });
    assert.deepEqual(scrollActionFor({ ...base, hash: '#caf%C3%A9' }), { type: 'hash', id: 'café' });
    assert.deepEqual(scrollActionFor({ ...base, hash: '#%E0' }), { type: 'hash', id: '%E0' });
  });

  // A plain <a href="#section"> makes a history entry the router reports as POP, with a
  // generic key that other entries share: its saved position belongs to another entry.
  it('scrolls to the section when only the hash changes on the same page, even on POP', () => {
    const samePage = { ...base, previousPathname: '/events', previousHash: '', hash: '#results' };
    assert.deepEqual(scrollActionFor({ ...samePage, navigationType: 'POP', savedTop: 5 }), { type: 'hash', id: 'results' });
    assert.deepEqual(scrollActionFor(samePage), { type: 'hash', id: 'results' });
  });

  it('restores on Back to another page whose address has a hash', () => {
    assert.deepEqual(
      scrollActionFor({ ...base, navigationType: 'POP', previousPathname: '/', hash: '#results', savedTop: 800 }),
      { type: 'restore', top: 800 },
    );
  });

  it('ignores an empty hash', () => {
    assert.deepEqual(scrollActionFor({ ...base, hash: '#' }), { type: 'top' });
  });

  // A first visit or a reload is not a route change: the browser's own position stands.
  it('does nothing on the first render without a saved position', () => {
    assert.deepEqual(scrollActionFor({ ...base, navigationType: 'POP', previousPathname: undefined }), { type: 'none' });
  });
});

describe('count-up animation', () => {
  it('eases out from 0 to 1', () => {
    assert.equal(easeOutExpo(0), 0);
    assert.equal(easeOutExpo(1), 1);
    assert.ok(easeOutExpo(0.5) > 0.9, 'most of the movement happens early');
  });

  it('counts whole numbers up to the exact target', () => {
    assert.equal(countUpValue(6879, 0), 0);
    assert.equal(countUpValue(6879, 1), 6879);
    assert.equal(countUpValue(6879, 2), 6879);
    assert.ok(Number.isInteger(countUpValue(6879, 0.3)));
    assert.ok(countUpValue(6879, 0.3) < 6879);
  });

  it('never counts past or below the target', () => {
    assert.equal(countUpValue(0, 0.5), 0);
    assert.ok(countUpValue(3, 0.99) <= 3);
  });
});
