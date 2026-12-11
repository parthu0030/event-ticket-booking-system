export const DATE_PRESETS = [
  { value: '', label: 'Any date' },
  { value: 'today', label: 'Today' },
  { value: 'tomorrow', label: 'Tomorrow' },
  { value: 'weekend', label: 'This weekend' },
  { value: 'week', label: 'Next 7 days' },
  { value: 'month', label: 'Next 30 days' },
];

function startOfDay(date) {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function endOfDay(date) {
  const copy = new Date(date);
  copy.setHours(23, 59, 59, 999);
  return copy;
}

function addDays(date, days) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

// Returns { from, to } in the user's local time zone, or null for "any date".
export function rangeForPreset(preset, now = new Date()) {
  switch (preset) {
    case 'today':
      return { from: now, to: endOfDay(now) };
    case 'tomorrow': {
      const tomorrow = addDays(now, 1);
      return { from: startOfDay(tomorrow), to: endOfDay(tomorrow) };
    }
    case 'weekend': {
      const day = now.getDay(); // 0 = Sunday, 6 = Saturday
      if (day === 0) return { from: now, to: endOfDay(now) };
      const saturday = addDays(now, 6 - day);
      return { from: day === 6 ? now : startOfDay(saturday), to: endOfDay(addDays(saturday, 1)) };
    }
    case 'week':
      return { from: now, to: endOfDay(addDays(now, 7)) };
    case 'month':
      return { from: now, to: endOfDay(addDays(now, 30)) };
    default:
      return null;
  }
}

// Converts "YYYY-MM-DD" values from date inputs into a local-time range.
export function rangeForCustomDates(fromValue, toValue) {
  if (!fromValue && !toValue) return null;
  return {
    from: fromValue ? new Date(`${fromValue}T00:00:00`) : undefined,
    to: toValue ? new Date(`${toValue}T23:59:59.999`) : undefined,
  };
}

export function toDateInputValue(date) {
  const local = new Date(date);
  const pad = (value) => String(value).padStart(2, '0');
  return `${local.getFullYear()}-${pad(local.getMonth() + 1)}-${pad(local.getDate())}`;
}

// "YYYY-MM-DDTHH:mm" in local time, as used by <input type="datetime-local">.
export function toDateTimeInputValue(date) {
  const local = new Date(date);
  const pad = (value) => String(value).padStart(2, '0');
  return `${toDateInputValue(local)}T${pad(local.getHours())}:${pad(local.getMinutes())}`;
}
