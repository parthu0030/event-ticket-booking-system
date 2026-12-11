import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { validateRegistration } from './authValidation.js';

const valid = { name: 'Asha Mehta', email: 'asha@example.com', password: 'correct-horse', confirmPassword: 'correct-horse' };

function passwordError(password) {
  return validateRegistration({ ...valid, password, confirmPassword: password }).password;
}

describe('validateRegistration password rules', () => {
  it('accepts a valid form', () => {
    assert.deepEqual(validateRegistration(valid), {});
  });

  it('accepts exactly 72 plain characters', () => {
    assert.equal(passwordError('a'.repeat(72)), undefined);
  });

  it('rejects more than 72 characters', () => {
    assert.equal(passwordError('a'.repeat(73)), 'Password must be at most 72 characters');
  });

  // Same rule as the API: bcrypt only uses the first 72 bytes, and "€" is 3 bytes.
  it('rejects a short password that is over 72 bytes', () => {
    assert.equal(
      passwordError('€'.repeat(40)),
      'Password is too long: accented letters and symbols count as more than one character',
    );
  });
});
