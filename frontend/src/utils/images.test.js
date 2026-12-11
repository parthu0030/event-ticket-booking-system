import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { imageSrcSet } from './events.js';

const UNSPLASH = 'https://images.unsplash.com/photo-1?w=1600&q=80&auto=format&fit=crop';

describe('responsive image candidates', () => {
  it('offers several widths of an Unsplash photo, up to the largest one needed', () => {
    const srcSet = imageSrcSet(UNSPLASH, 960);
    const candidates = srcSet.split(', ').map((entry) => entry.split(' '));

    // 800w: a full-width card on a 390 px phone at 2x needs about 712 px. Without it the
    // browser would jump to 960w, more than the single 900 px image used before srcset.
    assert.deepEqual(candidates.map(([, width]) => width), ['320w', '480w', '640w', '800w', '960w']);
    for (const [url, width] of candidates) {
      const parsed = new URL(url);
      assert.equal(parsed.searchParams.get('w'), width.slice(0, -1));
      assert.equal(parsed.searchParams.get('q'), '80'); // other parameters are kept
    }
  });

  it('still works when the stored URL already asks for the largest width', () => {
    const srcSet = imageSrcSet('https://images.unsplash.com/photo-1?w=960', 960);
    assert.match(srcSet ?? '', /960w$/);
  });

  it('gives no srcset for hosts that cannot resize images', () => {
    assert.equal(imageSrcSet('https://example.com/photo.jpg', 960), undefined);
    assert.equal(imageSrcSet('', 960), undefined);
    assert.equal(imageSrcSet('not a url', 960), undefined);
  });
});
