import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { robotsTxt } from './robots.js';

const disallowed = (text) => text.split('\n').filter((line) => line.startsWith('Disallow: ')).map((line) => line.slice(10));

describe('robots.txt', () => {
  it('keeps crawlers out of sign-in, account, booking and admin pages', () => {
    const text = robotsTxt({ apiUrl: 'https://api.gather.example/api' });
    assert.match(text, /^User-agent: \*$/m);
    assert.deepEqual(disallowed(text).sort(), ['/admin', '/bookings', '/login', '/my-bookings', '/profile', '/register']);
  });

  it('leaves the public pages open', () => {
    const text = robotsTxt({ apiUrl: 'https://api.gather.example/api' });
    for (const path of ['/', '/events', '/about']) assert.equal(disallowed(text).includes(path), false, path);
  });

  it('points at the API sitemap with an absolute URL', () => {
    assert.match(robotsTxt({ apiUrl: 'https://api.gather.example/api/' }), /^Sitemap: https:\/\/api\.gather\.example\/api\/sitemap\.xml$/m);
  });

  it('resolves a relative API URL against the site URL', () => {
    const text = robotsTxt({ apiUrl: '/api', siteUrl: 'https://gather.example' });
    assert.match(text, /^Sitemap: https:\/\/gather\.example\/api\/sitemap\.xml$/m);
  });

  it('leaves the Sitemap line out when no absolute URL can be formed', () => {
    assert.doesNotMatch(robotsTxt({ apiUrl: '/api' }), /Sitemap:/);
  });
});
