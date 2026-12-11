import { z } from 'zod';

// The frontend keeps a matching list (with icons) in src/utils/categories.js.
export const EVENT_CATEGORIES = [
  'Music',
  'Comedy',
  'Sports',
  'Workshops',
  'Technology',
  'Art & Culture',
  'Food & Lifestyle',
];

export const MAX_PRICE_IN_PAISE = 10_000_000; // ₹1,00,000
// Also enforced by add-seats (services/event.service.js), so capacity never grows past it.
export const MAX_SEATS = 100_000;

const text = (label, min, max) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(min, `${label} must be at least ${min} characters`)
    .max(max, `${label} must be at most ${max} characters`);

const emptyToUndefined = (value) => (value === '' ? undefined : value);

const eventFields = {
  code: z
    .string({ error: 'Event code is required' })
    .trim()
    .toUpperCase()
    .regex(
      /^[A-Z0-9][A-Z0-9-]{2,29}$/,
      'Event code must be 3-30 characters using letters, numbers and hyphens',
    ),
  name: text('Name', 3, 120),
  description: text('Description', 10, 5000),
  category: z.enum(EVENT_CATEGORIES, {
    error: `Category must be one of: ${EVENT_CATEGORIES.join(', ')}`,
  }),
  organizer: text('Organizer', 2, 120),
  venue: text('Venue', 2, 120),
  address: text('Address', 5, 250),
  city: text('City', 2, 60),
  date: z.coerce
    .date({ error: 'Enter a valid date and time' })
    .refine((date) => date > new Date(), 'Event date must be in the future'),
  priceInPaise: z
    .number({ error: 'Price is required' })
    .int('Price must be a whole number of paise')
    .min(0, 'Price cannot be negative')
    .max(MAX_PRICE_IN_PAISE, 'Price cannot exceed ₹1,00,000'),
  imageUrl: z.preprocess(
    (value) => (value === '' ? null : value),
    z
      .url({ protocol: /^https?$/, error: 'Image URL must be a valid http(s) URL' })
      .max(2048, 'Image URL is too long')
      .nullish(),
  ),
  isFeatured: z.boolean().optional(),
};

const totalSeats = z
  .number({ error: 'Total seats is required' })
  .int('Total seats must be a whole number')
  .min(1, 'An event needs at least 1 seat')
  .max(MAX_SEATS, `Total seats cannot exceed ${MAX_SEATS}`);

export const createEventSchema = z.object({ ...eventFields, totalSeats });

// Seat counts are deliberately not editable here: they change only through
// add-seats and bookings, so availability always stays consistent.
export const updateEventSchema = z
  .object(eventFields)
  .partial()
  .refine((data) => Object.keys(data).length > 0, 'Provide at least one field to update');

export const addSeatsSchema = z.object({
  seats: z
    .number({ error: 'Seats must be a number' })
    .int('Seats must be a whole number')
    .min(1, 'Add at least 1 seat')
    .max(MAX_SEATS, `You can add at most ${MAX_SEATS} seats at a time`),
});

export const listEventsQuerySchema = z.object({
  includePast: z
    .enum(['true', 'false'])
    .optional()
    .transform((value) => value === 'true'),
});

const optionalQuery = (schema) => z.preprocess(emptyToUndefined, schema.optional());

export const searchEventsQuerySchema = z
  .object({
    q: optionalQuery(z.string().trim().max(100)),
    category: optionalQuery(z.enum(EVENT_CATEGORIES, { error: 'Unknown category' })),
    city: optionalQuery(z.string().trim().max(60)),
    from: optionalQuery(z.coerce.date({ error: 'from must be a valid date' })),
    to: optionalQuery(z.coerce.date({ error: 'to must be a valid date' })),
    minPriceInPaise: optionalQuery(z.coerce.number().int().min(0)),
    maxPriceInPaise: optionalQuery(z.coerce.number().int().min(0)),
  })
  .refine((query) => !query.from || !query.to || query.from <= query.to, {
    message: 'from must be before to',
    path: ['to'],
  })
  .refine(
    (query) =>
      query.minPriceInPaise === undefined ||
      query.maxPriceInPaise === undefined ||
      query.minPriceInPaise <= query.maxPriceInPaise,
    { message: 'minPriceInPaise must not exceed maxPriceInPaise', path: ['maxPriceInPaise'] },
  );
