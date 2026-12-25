import { Router } from 'express';

import {
  requireAuth,
  requireRole,
  requireVerifiedStudent,
} from '../../shared/auth.js';

import {
  getPackages,
  postPromotion,
  getMine,
  getAdminPackages,
  postAdminPackage,
  patchAdminPackage,
  getAdminPromotions,
  patchAdminPromotion,
} from './controller.js';

export const promotionsRouter = Router();

// Student endpoints
promotionsRouter.get(
  '/promotion-packages',
  getPackages
);

promotionsRouter.post(
  '/products/:id/promotions',
  requireAuth,
  requireVerifiedStudent,
  postPromotion
);

promotionsRouter.get(
  '/me/promotions',
  requireAuth,
  requireVerifiedStudent,
  getMine
);

// Admin endpoints
promotionsRouter.get(
  '/admin/promotion-packages',
  requireAuth,
  requireRole('SUPER_ADMIN'),
  getAdminPackages
);

promotionsRouter.post(
  '/admin/promotion-packages',
  requireAuth,
  requireRole('SUPER_ADMIN'),
  postAdminPackage
);

promotionsRouter.patch(
  '/admin/promotion-packages/:id',
  requireAuth,
  requireRole('SUPER_ADMIN'),
  patchAdminPackage
);

promotionsRouter.get(
  '/admin/promotions',
  requireAuth,
  requireRole('SUPER_ADMIN'),
  getAdminPromotions
);

promotionsRouter.patch(
  '/admin/promotions/:id',
  requireAuth,
  requireRole('SUPER_ADMIN'),
  patchAdminPromotion
);