import type { Prisma } from '../../generated/prisma/client.js';

import { getDb } from '../../shared/db.js';
import { ApiError } from '../../shared/http.js';

export type NotificationType =
  | 'MESSAGE'
  | 'VERIFICATION'
  | 'ORDER_REQUEST'
  | 'SELLER_RESPONSE'
  | 'DELIVERY'
  | 'BUYER_ACCEPTANCE'
  | 'DISPUTE'
  | 'PAYMENT'
  | 'PROMOTION'
  | 'BUSINESS';

export type NotificationPayload = Prisma.InputJsonObject;

export async function createNotification(
  userId: string,
  type: NotificationType,
  payload: NotificationPayload,
  transaction?: Prisma.TransactionClient
) {
  const db = transaction ?? getDb();

  return db.notification.create({
    data: {
      userId,
      type,
      payload,
    },
  });
}

export async function listNotifications(userId: string) {
  return getDb().notification.findMany({
    where: {
      userId,
    },
    orderBy: {
      createdAt: 'desc',
    },
    take: 100,
    select: {
      id: true,
      type: true,
      payload: true,
      readAt: true,
      createdAt: true,
    },
  });
}

export async function markNotificationRead(
  userId: string,
  id: string
) {
  const result = await getDb().notification.updateMany({
    where: {
      id,
      userId,
      readAt: null,
    },
    data: {
      readAt: new Date(),
    },
  });

  if (!result.count) {
    const exists = await getDb().notification.findFirst({
      where: {
        id,
        userId,
      },
      select: {
        id: true,
      },
    });

    if (!exists) {
      throw new ApiError(
        404,
        'NOTIFICATION_NOT_FOUND',
        'Notification not found.'
      );
    }
  }

  return getDb().notification.findFirstOrThrow({
    where: {
      id,
      userId,
    },
    select: {
      id: true,
      type: true,
      payload: true,
      readAt: true,
      createdAt: true,
    },
  });
}