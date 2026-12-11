import { describe, expect, it } from 'vitest';
import { readSessionCookie, sessionCookieOptions } from '../src/utils/sessionCookie.js';

describe('sessionCookieOptions', () => {
  it('marks the cookie Secure in production', () => {
    expect(sessionCookieOptions({ NODE_ENV: 'production', COOKIE_SAME_SITE: 'lax' })).toEqual({
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/api',
    });
  });

  it('leaves Secure off in development, where the API runs on plain http://localhost', () => {
    expect(sessionCookieOptions({ NODE_ENV: 'development', COOKIE_SAME_SITE: 'lax' })).toMatchObject({
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
    });
  });

  it('always marks a SameSite=None cookie Secure, because browsers drop it otherwise', () => {
    expect(sessionCookieOptions({ NODE_ENV: 'development', COOKIE_SAME_SITE: 'none' })).toMatchObject({
      secure: true,
      sameSite: 'none',
    });
  });
});

describe('readSessionCookie', () => {
  const requestWithCookie = (cookie) => ({ headers: cookie === undefined ? {} : { cookie } });

  it('finds the session cookie among others', () => {
    expect(readSessionCookie(requestWithCookie('theme=dark; gather_session=abc.def.ghi; other=1'))).toBe('abc.def.ghi');
  });

  it('returns undefined when there is no cookie header or no session cookie', () => {
    expect(readSessionCookie(requestWithCookie(undefined))).toBeUndefined();
    expect(readSessionCookie(requestWithCookie('theme=dark'))).toBeUndefined();
  });

  it('ignores an empty session cookie', () => {
    expect(readSessionCookie(requestWithCookie('gather_session='))).toBeUndefined();
  });

  it('does not match a cookie whose name only ends with the session cookie name', () => {
    expect(readSessionCookie(requestWithCookie('not_gather_session=abc'))).toBeUndefined();
  });
});
