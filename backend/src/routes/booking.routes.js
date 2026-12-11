import { Router } from 'express';
import * as bookingController from '../controllers/booking.controller.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/me', bookingController.listMyBookings);
router.post('/:id/cancel', bookingController.cancelBooking);

export default router;
