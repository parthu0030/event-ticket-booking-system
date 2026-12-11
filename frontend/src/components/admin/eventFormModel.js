import { startOfLocalDay } from '../../utils/adminEvents.js';
import { CATEGORY_NAMES } from '../../utils/categories.js';
import { toDateTimeInputValue } from '../../utils/dateRanges.js';

// Limits mirror backend/src/validators/event.validator.js; the API re-validates everything.
export const MAX_PRICE_IN_RUPEES = 100_000;
export const MAX_SEATS = 100_000;
const CODE_PATTERN = /^[A-Z0-9][A-Z0-9-]{2,29}$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;
const formatCount = (value) => value.toLocaleString('en-IN');

export const EMPTY_EVENT_VALUES = {
  name: '',
  code: '',
  category: '',
  organizer: '',
  description: '',
  date: '',
  time: '',
  venue: '',
  address: '',
  city: '',
  price: '',
  totalSeats: '',
  imageUrl: '',
  isFeatured: false,
};

// The API stores one date-time. The form edits the local date and the start time separately.
export function toFormValues(event) {
  const [date, time] = toDateTimeInputValue(event.date).split('T');
  return {
    name: event.name,
    code: event.code,
    category: event.category,
    organizer: event.organizer,
    description: event.description,
    date,
    time,
    venue: event.venue,
    address: event.address,
    city: event.city,
    price: String(event.priceInPaise / 100),
    totalSeats: String(event.totalSeats),
    imageUrl: event.imageUrl ?? '',
    isFeatured: event.isFeatured,
  };
}

// Local start date-time from the two fields, or null if either is missing or invalid.
function startDateTime({ date, time }) {
  const day = startOfLocalDay(date);
  const match = TIME_PATTERN.exec(time ?? '');
  if (!day || !match) return null;
  day.setHours(Number(match[1]), Number(match[2]));
  return day;
}

// "Neon Tides: Live in Mumbai" -> "NEON-TIDES-LIVE-IN-MUMBAI" (trimmed to fit the API's limit).
export function suggestCode(name) {
  return name
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-+/, '')
    .slice(0, 30)
    .replace(/-+$/, '');
}

function isHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function checkLength(errors, values, field, label, min, max) {
  const length = values[field].trim().length;
  if (length === 0) errors[field] = `${label} is required`;
  else if (length < min) errors[field] = `${label} must be at least ${min} characters`;
  else if (length > max) errors[field] = `${label} must be at most ${max} characters`;
}

// `initialValues` is set when editing: an unchanged past start is allowed then, because
// unchanged fields are not sent to the API.
export function validateEventValues(values, { initialValues, includeSeats, now = new Date() }) {
  const errors = {};
  checkLength(errors, values, 'name', 'Name', 3, 120);
  if (!values.code.trim()) errors.code = 'Event code is required';
  else if (!CODE_PATTERN.test(values.code.trim().toUpperCase())) {
    errors.code = 'Use 3–30 letters, numbers or hyphens, starting with a letter or number';
  }
  if (!CATEGORY_NAMES.includes(values.category)) errors.category = 'Choose a category';
  checkLength(errors, values, 'organizer', 'Organizer', 2, 120);
  checkLength(errors, values, 'description', 'Description', 10, 5000);
  checkLength(errors, values, 'venue', 'Venue', 2, 120);
  checkLength(errors, values, 'address', 'Address', 5, 250);
  checkLength(errors, values, 'city', 'City', 2, 60);

  if (!values.date) errors.date = 'Choose a date';
  else if (!startOfLocalDay(values.date)) errors.date = 'Enter a valid date';
  if (!values.time) errors.time = 'Choose a start time';
  else if (!TIME_PATTERN.test(values.time)) errors.time = 'Enter a valid start time';

  const start = startDateTime(values);
  const startUnchanged = initialValues && values.date === initialValues.date && values.time === initialValues.time;
  if (start && !startUnchanged && start <= now) errors.date = 'The event must start in the future';

  const price = Number(values.price);
  if (values.price.trim() === '') errors.price = 'Enter a price (0 for a free event)';
  else if (!Number.isFinite(price) || price < 0) errors.price = 'Price cannot be negative';
  else if (price > MAX_PRICE_IN_RUPEES) errors.price = 'Price cannot exceed ₹1,00,000';
  else if (Math.round(price * 100) !== Number((price * 100).toFixed(6))) errors.price = 'Use at most two decimal places';

  if (includeSeats) {
    const seats = values.totalSeats.trim() === '' ? Number.NaN : Number(values.totalSeats);
    if (!Number.isInteger(seats) || seats < 1) errors.totalSeats = 'Total seats must be a whole number of at least 1';
    else if (seats > MAX_SEATS) errors.totalSeats = `Total seats cannot exceed ${formatCount(MAX_SEATS)}`;
  }

  const imageUrl = values.imageUrl.trim();
  if (imageUrl && (!isHttpUrl(imageUrl) || imageUrl.length > 2048)) {
    errors.imageUrl = 'Enter a full image URL starting with http:// or https://';
  }

  return errors;
}

// The body POST /api/events (and, filtered by changedFields, PUT /api/events/:id) expects.
export function toEventPayload(values, { includeSeats }) {
  const payload = {
    code: values.code.trim().toUpperCase(),
    name: values.name.trim(),
    category: values.category,
    organizer: values.organizer.trim(),
    description: values.description.trim(),
    date: startDateTime(values)?.toISOString() ?? null,
    venue: values.venue.trim(),
    address: values.address.trim(),
    city: values.city.trim(),
    priceInPaise: Math.round(Number(values.price) * 100),
    imageUrl: values.imageUrl.trim() || null,
    isFeatured: values.isFeatured,
  };
  if (includeSeats) payload.totalSeats = Number(values.totalSeats);
  return payload;
}

// Only the fields that differ from the saved event, so unchanged fields are never resent.
export function changedFields(values, initialValues) {
  const next = toEventPayload(values, { includeSeats: false });
  const previous = toEventPayload(initialValues, { includeSeats: false });
  return Object.fromEntries(Object.entries(next).filter(([key, value]) => value !== previous[key]));
}

// API field names -> form field names.
export function mapServerField(field) {
  return field === 'priceInPaise' ? 'price' : field;
}

// Mirrors POST /api/events/:id/add-seats: a whole number of at least 1, and the capacity
// stays within MAX_SEATS. Returns an error message, or null when the value is valid.
export function validateSeatsToAdd(value, event) {
  const text = String(value).trim();
  if (text === '') return 'Enter how many seats to add';
  const seats = Number(text);
  if (!Number.isInteger(seats)) return 'Seats must be a whole number';
  if (seats < 1) return 'Add at least 1 seat';
  if (event.totalSeats + seats > MAX_SEATS) {
    return `Total seats cannot exceed ${formatCount(MAX_SEATS)} (this event has ${formatCount(event.totalSeats)})`;
  }
  return null;
}
