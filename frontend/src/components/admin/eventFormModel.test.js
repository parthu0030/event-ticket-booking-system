import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  changedFields,
  EMPTY_EVENT_VALUES,
  mapServerField,
  toEventPayload,
  toFormValues,
  validateEventValues,
  validateSeatsToAdd,
} from './eventFormModel.js';

// Local-time strings, so the tests pass in any time zone.
const NOW = new Date('2026-12-11T12:00:00');

const VALID = {
  name: 'Neon Tides: An Indie Night',
  code: 'neon-tides-2027',
  category: 'Music',
  organizer: 'Low Light Collective',
  description: 'Four indie acts and a full light show by the sea.',
  date: '2027-01-10',
  time: '19:30',
  venue: 'Tidewater Hall',
  address: 'Gate 3, Seaface Arts Quarter, Worli',
  city: 'Mumbai',
  price: '899',
  totalSeats: '300',
  imageUrl: '',
  isFeatured: false,
};

const SAVED_EVENT = {
  id: 'evt-1',
  name: 'Neon Tides: An Indie Night',
  code: 'NEON-TIDES-2027',
  category: 'Music',
  organizer: 'Low Light Collective',
  description: 'Four indie acts and a full light show by the sea.',
  date: new Date('2027-01-10T19:30:00').toISOString(),
  venue: 'Tidewater Hall',
  address: 'Gate 3, Seaface Arts Quarter, Worli',
  city: 'Mumbai',
  priceInPaise: 89900,
  totalSeats: 300,
  availableSeats: 297,
  imageUrl: null,
  isFeatured: true,
};

const validate = (values, options = {}) => validateEventValues(values, { includeSeats: true, now: NOW, ...options });

describe('toFormValues', () => {
  it('splits the saved date into a local date and start time', () => {
    const values = toFormValues(SAVED_EVENT);
    assert.equal(values.date, '2027-01-10');
    assert.equal(values.time, '19:30');
    assert.equal(values.price, '899');
    assert.equal(values.imageUrl, '');
    assert.equal(values.isFeatured, true);
  });
});

describe('validateEventValues', () => {
  it('accepts a complete event', () => {
    assert.deepEqual(validate(VALID), {});
  });

  it('names every required field that is empty', () => {
    const errors = validate(EMPTY_EVENT_VALUES);
    assert.deepEqual(Object.keys(errors).sort(), [
      'address',
      'category',
      'city',
      'code',
      'date',
      'description',
      'name',
      'organizer',
      'price',
      'time',
      'totalSeats',
      'venue',
    ]);
    assert.equal(errors.date, 'Choose a date');
    assert.equal(errors.time, 'Choose a start time');
    assert.equal(errors.code, 'Event code is required');
  });

  it('explains the code format when a code is given but invalid', () => {
    assert.equal(
      validate({ ...VALID, code: 'x' }).code,
      'Use 3–30 letters, numbers or hyphens, starting with a letter or number',
    );
  });

  it('rejects a date or time that does not exist', () => {
    assert.equal(validate({ ...VALID, date: '2027-02-30' }).date, 'Enter a valid date');
    assert.equal(validate({ ...VALID, date: '10/01/2027' }).date, 'Enter a valid date');
    assert.equal(validate({ ...VALID, time: '25:00' }).time, 'Enter a valid start time');
  });

  it('requires the start to be in the future', () => {
    assert.equal(validate({ ...VALID, date: '2026-12-11', time: '11:59' }).date, 'The event must start in the future');
    assert.equal(validate({ ...VALID, date: '2026-12-11', time: '12:01' }).date, undefined);
  });

  it('allows an unchanged past start when editing, because it is not sent', () => {
    const past = { ...VALID, date: '2026-12-01', time: '18:00' };
    assert.deepEqual(validate(past, { initialValues: past, includeSeats: false }), {});
  });

  it('rejects a negative price and more than two decimal places', () => {
    assert.equal(validate({ ...VALID, price: '-1' }).price, 'Price cannot be negative');
    assert.equal(validate({ ...VALID, price: '10.505' }).price, 'Use at most two decimal places');
    assert.equal(validate({ ...VALID, price: '0' }).price, undefined);
  });

  it('requires total seats to be a whole number above zero', () => {
    for (const totalSeats of ['0', '-5', '12.5', 'ten']) {
      assert.equal(validate({ ...VALID, totalSeats }).totalSeats, 'Total seats must be a whole number of at least 1', totalSeats);
    }
    assert.equal(validate({ ...VALID, totalSeats: '100001' }).totalSeats, 'Total seats cannot exceed 1,00,000');
  });
});

describe('toEventPayload', () => {
  it('builds the body POST /api/events expects', () => {
    assert.deepEqual(toEventPayload(VALID, { includeSeats: true }), {
      code: 'NEON-TIDES-2027',
      name: 'Neon Tides: An Indie Night',
      category: 'Music',
      organizer: 'Low Light Collective',
      description: 'Four indie acts and a full light show by the sea.',
      date: new Date('2027-01-10T19:30:00').toISOString(),
      venue: 'Tidewater Hall',
      address: 'Gate 3, Seaface Arts Quarter, Worli',
      city: 'Mumbai',
      priceInPaise: 89900,
      imageUrl: null,
      isFeatured: false,
      totalSeats: 300,
    });
  });
});

describe('changedFields', () => {
  const saved = toFormValues(SAVED_EVENT);

  it('sends nothing when nothing changed', () => {
    assert.deepEqual(changedFields(saved, saved), {});
  });

  it('sends only the fields that changed', () => {
    assert.deepEqual(changedFields({ ...saved, venue: 'The Dome', price: '999' }, saved), {
      venue: 'The Dome',
      priceInPaise: 99900,
    });
  });

  it('sends the combined date when only the start time changed', () => {
    assert.deepEqual(changedFields({ ...saved, time: '21:00' }, saved), {
      date: new Date('2027-01-10T21:00:00').toISOString(),
    });
  });
});

describe('mapServerField', () => {
  it('shows API errors on the matching form fields', () => {
    assert.equal(mapServerField('priceInPaise'), 'price');
    assert.equal(mapServerField('date'), 'date');
    assert.equal(mapServerField('venue'), 'venue');
  });
});

describe('validateSeatsToAdd', () => {
  const event = { totalSeats: 300, availableSeats: 297 };

  it('accepts a whole number of seats above zero', () => {
    assert.equal(validateSeatsToAdd('50', event), null);
  });

  it('explains what is wrong with any other value', () => {
    assert.equal(validateSeatsToAdd('', event), 'Enter how many seats to add');
    assert.equal(validateSeatsToAdd('0', event), 'Add at least 1 seat');
    assert.equal(validateSeatsToAdd('-5', event), 'Add at least 1 seat');
    assert.equal(validateSeatsToAdd('2.5', event), 'Seats must be a whole number');
    assert.equal(validateSeatsToAdd('ten', event), 'Seats must be a whole number');
  });

  it('keeps the capacity within 1,00,000 seats', () => {
    const large = { totalSeats: 99_990, availableSeats: 99_000 };
    assert.equal(validateSeatsToAdd('10', large), null);
    assert.equal(validateSeatsToAdd('11', large), 'Total seats cannot exceed 1,00,000 (this event has 99,990)');
  });
});
