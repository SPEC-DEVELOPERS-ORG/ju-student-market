import { Router } from 'express';
import { requireAuth } from '../../shared/auth.js';

import {
  getNotifications, 
  readNotification,
} from './controller.js';

export const notificationsRouter = Router();

notificationsRouter.get(
  '/notifications',
  requireAuth,
  getNotifications
);

notificationsRouter.patch(
  '/notifications/:id/read',
  requireAuth,
  readNotification
);