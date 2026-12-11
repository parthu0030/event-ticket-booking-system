import { z } from 'zod';
import { EVENT_CATEGORIES, MAX_PRICE_IN_PAISE } from './event.validator.js';

// Gather Match preferences. PUT replaces the whole profile, so every field is optional and
// a field left out is stored as "not set". Unknown keys such as `userId` are stripped: the
// profile always belongs to the signed-in user.

// Interests are event categories, so every one of them can actually match an event.
const MAX_INTERESTS_SENT = 20;

const budget = (label) =>
  z
    .number({ error: `${label} must be a number of paise` })
    .int(`${label} must be a whole number of paise`)
    .min(0, `${label} cannot be negative`)
    .max(MAX_PRICE_IN_PAISE, `${label} cannot exceed ₹1,00,000`)
    .nullish()
    .transform((value) => value ?? null);

export const preferencesSchema = z
  .object({
    interests: z
      .array(z.enum(EVENT_CATEGORIES, { error: `Interests must be from: ${EVENT_CATEGORIES.join(', ')}` }), {
        error: 'Interests must be a list of categories',
      })
      .max(MAX_INTERESTS_SENT, 'Too many interests')
      .optional()
      // Duplicates are dropped; the first choice keeps its place.
      .transform((interests) => [...new Set(interests ?? [])]),
    preferredCity: z
      .string({ error: 'Preferred city must be text' })
      .trim()
      .max(60, 'Preferred city must be at most 60 characters')
      .refine((city) => city === '' || city.length >= 2, 'Preferred city must be at least 2 characters')
      .nullish()
      .transform((city) => city || null),
    minBudgetInPaise: budget('Minimum budget'),
    maxBudgetInPaise: budget('Maximum budget'),
    onlyWithinBudget: z
      .boolean({ error: 'onlyWithinBudget must be true or false' })
      .optional()
      .transform((value) => value ?? false),
  })
  .refine(
    ({ minBudgetInPaise: min, maxBudgetInPaise: max }) => min === null || max === null || min <= max,
    { message: 'Minimum budget must not be more than the maximum budget', path: ['maxBudgetInPaise'] },
  )
  .refine(
    ({ onlyWithinBudget, minBudgetInPaise, maxBudgetInPaise }) =>
      !onlyWithinBudget || minBudgetInPaise !== null || maxBudgetInPaise !== null,
    { message: 'Set a budget before choosing to see only events within it', path: ['onlyWithinBudget'] },
  );
