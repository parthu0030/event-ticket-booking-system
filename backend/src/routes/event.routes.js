import { Router } from 'express';
import * as bookingController from '../controllers/booking.controller.js';
import * as eventController from '../controllers/event.controller.js';
import * as recommendationController from '../controllers/recommendation.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { bookTicketsSchema } from '../validators/booking.validator.js';
import {
  addSeatsSchema,
  createEventSchema,
  listEventsQuerySchema,
  searchEventsQuerySchema,
  updateEventSchema,
} from '../validators/event.validator.js';

const router = Router();
const adminOnly = [authenticate, authorize('ADMIN')];

// Public. Fixed paths are registered before "/:id" so they are not read as an id.
router.get('/', validate({ query: listEventsQuerySchema }), eventController.listEvents);
router.get('/search', validate({ query: searchEventsQuerySchema }), eventController.searchEvents);
router.get('/cities', eventController.listCities);
// Gather Match: ranked for the signed-in user from their saved preferences.
router.get('/recommendations', authenticate, recommendationController.getRecommendations);
router.get('/:id', eventController.getEvent);

// Signed-in users
router.post('/:id/book', authenticate, validate({ body: bookTicketsSchema }), bookingController.bookTickets);

// Admin only
router.post('/', adminOnly, validate({ body: createEventSchema }), eventController.createEvent);
router.put('/:id', adminOnly, validate({ body: updateEventSchema }), eventController.updateEvent);
router.delete('/:id', adminOnly, eventController.deleteEvent);
router.post('/:id/add-seats', adminOnly, validate({ body: addSeatsSchema }), eventController.addSeats);

export default router;
