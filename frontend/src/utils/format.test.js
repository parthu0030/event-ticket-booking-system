import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formatDateTime, formatDayAndTime, formatTime } from './format.js';

const EVENING = '2026-12-16T05:30:00.000Z';

describe('time formatting', () => {
  // A normal space lets "11:00 AM" break across two lines on narrow event cards.
  it('keeps the hour and AM/PM together with a non-breaking space', () => {
    const time = formatTime(EVENING);
    assert.match(time, /^\d{1,2}:\d{2} (AM|PM)$/);
  });

  it('uses the same unbreakable time inside longer date labels', () => {
    assert.match(formatDayAndTime(EVENING), /\d{1,2}:\d{2} (AM|PM)$/);
    assert.match(formatDateTime(EVENING), /\d{1,2}:\d{2} (AM|PM)$/);
  });
});
