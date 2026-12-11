import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { getReturnTo, loginRedirectState, readResumeBooking } from './authRedirect.js';

describe('loginRedirectState', () => {
  it('remembers the current path and query string', () => {
    assert.deepEqual(loginRedirectState({ pathname: '/my-bookings', search: '?filter=past' }), { from: '/my-bookings?filter=past' });
  });

  it('carries state for the page to pick up after login', () => {
    assert.deepEqual(loginRedirectState({ pathname: '/events/abc', search: '' }, { resumeBooking: { quantity: 3 } }), {
      from: '/events/abc',
      returnState: { resumeBooking: { quantity: 3 } },
    });
  });
});

describe('getReturnTo', () => {
  it('returns to the remembered page with its state', () => {
    assert.deepEqual(getReturnTo({ from: '/events/abc', returnState: { resumeBooking: { quantity: 2 } } }), {
      to: '/events/abc',
      state: { resumeBooking: { quantity: 2 } },
    });
  });

  it('goes home when nothing was remembered', () => {
    assert.deepEqual(getReturnTo(null), { to: '/', state: undefined });
    assert.deepEqual(getReturnTo({}), { to: '/', state: undefined });
  });

  // A new account with nowhere to return to is offered Gather Match onboarding.
  it('uses the fallback destination when nothing was remembered', () => {
    const onboarding = { to: '/for-you', state: { welcome: true } };
    assert.deepEqual(getReturnTo(null, onboarding), onboarding);
    assert.deepEqual(getReturnTo({ from: 'https://evil.example' }, onboarding), onboarding);
  });

  it('prefers the remembered page over the fallback', () => {
    const onboarding = { to: '/for-you', state: { welcome: true } };
    assert.deepEqual(getReturnTo({ from: '/events/abc' }, onboarding), { to: '/events/abc', state: undefined });
  });

  it('never leaves the app', () => {
    for (const from of ['https://evil.example', '//evil.example', '/\\evil.example', 'javascript:alert(1)', 'events']) {
      assert.deepEqual(getReturnTo({ from }), { to: '/', state: undefined }, from);
    }
  });

  it('does not send a signed-in user back to the login or register page', () => {
    assert.deepEqual(getReturnTo({ from: '/login' }), { to: '/', state: undefined });
    assert.deepEqual(getReturnTo({ from: '/register?x=1' }), { to: '/', state: undefined });
  });
});

describe('readResumeBooking', () => {
  it('returns the ticket quantity chosen before logging in', () => {
    assert.deepEqual(readResumeBooking({ resumeBooking: { quantity: 4 } }), { quantity: 4 });
  });

  it('ignores missing or invalid quantities', () => {
    assert.equal(readResumeBooking(null), null);
    assert.equal(readResumeBooking({}), null);
    assert.equal(readResumeBooking({ resumeBooking: { quantity: 0 } }), null);
    assert.equal(readResumeBooking({ resumeBooking: { quantity: 2.5 } }), null);
    assert.equal(readResumeBooking({ resumeBooking: { quantity: '3' } }), null);
    assert.equal(readResumeBooking({ resumeBooking: { quantity: 11 } }), null);
  });
});
