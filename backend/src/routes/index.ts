// ============================================================
// Central Route Registry
// All routes are versioned under /api/v1
// ============================================================

import { Router } from 'express';
import authRoutes from './auth.routes';
import vehicleRoutes from './vehicle.routes';
import vehicleCategoryRoutes from './vehicleCategory.routes';
import bookingRoutes from './booking.routes';
import customerRoutes from './customer.routes';
import paymentRoutes from './payment.routes';
import newsRoutes from './news.routes';
import reportRoutes from './report.routes';
import usersRoutes from './users.routes';
import settingsRoutes from './settings.routes';
import webhookRoutes from './webhook.routes';
import carSaleRoutes from './carSale.routes';
import saleCategoryRoutes from './saleCategory.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/vehicles', vehicleRoutes);
router.use('/vehicle-categories', vehicleCategoryRoutes);  // rental categories
router.use('/bookings', bookingRoutes);
router.use('/customers', customerRoutes);
router.use('/payments', paymentRoutes);
router.use('/news', newsRoutes);
router.use('/reports', reportRoutes);
router.use('/users', usersRoutes);
router.use('/settings', settingsRoutes);
router.use('/webhooks', webhookRoutes);
router.use('/car-sales', carSaleRoutes);                   // cars for sale (public + admin)
router.use('/sale-categories', saleCategoryRoutes);        // sale categories

export default router;
