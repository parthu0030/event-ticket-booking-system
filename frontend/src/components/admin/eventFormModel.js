import { CATEGORY_NAMES } from '../../utils/categories.js';
import { toDateTimeInputValue } from '../../utils/dateRanges.js';

// Limits mirror backend/src/validators/event.validator.js; the API re-validates everything.
export const MAX_PRICE_IN_RUPEES = 100_000;
export const MAX_SEATS = 100_000;
const CODE_PATTERN = /^[A-Z0-9][A-Z0-9-]{2,29}$/;

export const EMPTY_EVENT_VALUES = {
  name: '',
  code: '',
  category: '',
  organizer: '',
  description: '',
  date: '',
  venue: '',
  address: '',
  city: '',
  price: '',
  totalSeats: '',
  imageUrl: '',
  isFeatured: false,
};

export function toFormValues(event) {
  return {
    name: event.name,
    code: event.code,
    category: event.category,
    organizer: event.organizer,
    description: event.description,
    date: toDateTimeInputValue(event.date),
    venue: event.venue,
    address: event.address,
    city: event.city,
    price: String(event.priceInPaise / 100),
    totalSeats: String(event.totalSeats),
    imageUrl: event.imageUrl ?? '',
    isFeatured: event.isFeatured,
  };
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

// `initialValues` is set when editing: an unchanged past date is allowed then,
// because unchanged fields are not sent to the API.
export function validateEventValues(values, { initialValues, includeSeats }) {
  const errors = {};
  checkLength(errors, values, 'name', 'Name', 3, 120);
  if (!CODE_PATTERN.test(values.code.trim().toUpperCase())) {
    errors.code = 'Use 3–30 letters, numbers or hyphens, starting with a letter or number';
  }
  if (!CATEGORY_NAMES.includes(values.category)) errors.category = 'Choose a category';
  checkLength(errors, values, 'organizer', 'Organizer', 2, 120);
  checkLength(errors, values, 'description', 'Description', 10, 5000);
  checkLength(errors, values, 'venue', 'Venue', 2, 120);
  checkLength(errors, values, 'address', 'Address', 5, 250);
  checkLength(errors, values, 'city', 'City', 2, 60);

  const dateUnchanged = initialValues && values.date === initialValues.date;
  if (!values.date) errors.date = 'Choose a date and time';
  else if (Number.isNaN(new Date(values.date).getTime())) errors.date = 'Enter a valid date and time';
  else if (!dateUnchanged && new Date(values.date) <= new Date()) errors.date = 'The event must be in the future';

  const price = Number(values.price);
  if (values.price.trim() === '') errors.price = 'Enter a price (0 for a free event)';
  else if (!Number.isFinite(price) || price < 0) errors.price = 'Price cannot be negative';
  else if (price > MAX_PRICE_IN_RUPEES) errors.price = 'Price cannot exceed ₹1,00,000';
  else if (Math.round(price * 100) !== Number((price * 100).toFixed(6))) errors.price = 'Use at most two decimal places';

  if (includeSeats) {
    const seats = Number(values.totalSeats);
    if (!Number.isInteger(seats) || seats < 1) errors.totalSeats = 'An event needs at least 1 seat';
    else if (seats > MAX_SEATS) errors.totalSeats = `Total seats cannot exceed ${MAX_SEATS.toLocaleString('en-IN')}`;
  }

  const imageUrl = values.imageUrl.trim();
  if (imageUrl && (!isHttpUrl(imageUrl) || imageUrl.length > 2048)) {
    errors.imageUrl = 'Enter a full image URL starting with http:// or https://';
  }

  return errors;
}

export function toEventPayload(values, { includeSeats }) {
  const payload = {
    code: values.code.trim().toUpperCase(),
    name: values.name.trim(),
    category: values.category,
    organizer: values.organizer.trim(),
    description: values.description.trim(),
    date: new Date(values.date).toISOString(),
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

// Only the fields that differ from the saved event, for PUT /events/:id.
export function changedFields(values, initialValues) {
  const next = toEventPayload(values, { includeSeats: false });
  const previous = toEventPayload(initialValues, { includeSeats: false });
  return Object.fromEntries(Object.entries(next).filter(([key, value]) => value !== previous[key]));
}

// API field names -> form field names.
export function mapServerField(field) {
  return field === 'priceInPaise' ? 'price' : field;
}
