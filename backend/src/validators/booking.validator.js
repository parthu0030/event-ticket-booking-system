import { z } from 'zod';

export const MAX_TICKETS_PER_BOOKING = 10;

export const bookTicketsSchema = z.object({
  quantity: z
    .number({ error: 'Quantity must be a number' })
    .int('Quantity must be a whole number')
    .min(1, 'Book at least 1 ticket')
    .max(MAX_TICKETS_PER_BOOKING, `You can book up to ${MAX_TICKETS_PER_BOOKING} tickets at a time`),
});
