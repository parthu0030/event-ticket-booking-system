import { Router } from 'express';
import { getSitemap } from '../controllers/sitemap.controller.js';
import authRoutes from './auth.routes.js';
import bookingRoutes from './booking.routes.js';
import eventRoutes from './event.routes.js';
import healthRoutes from './health.routes.js';
import userRoutes from './user.routes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/events', eventRoutes);
router.use('/bookings', bookingRoutes);
router.use('/users', userRoutes);
router.get('/sitemap.xml', getSitemap);

export default router;
