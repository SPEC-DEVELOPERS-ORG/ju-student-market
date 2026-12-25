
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

const notificationSelect = {
  id: true,
  type: true,
  payload: true,
  readAt: true,
  createdAt: true,
} satisfies Prisma.NotificationSelect;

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
    // Only return notifications belonging to the authenticated user.
    where: {
      userId,
    },
    orderBy: {
      createdAt: 'desc',
    },
    take: 100,
    select: notificationSelect,
  });
}

export async function markNotificationRead(
  userId: string,
  id: string
) {
  const db = getDb();

  // Update only this user's notification if it is still unread.
  const result = await db.notification.updateMany({
    where: {
      id,
      userId,
      readAt: null,
    },
    data: {
      readAt: new Date(),
    },
  });

  // If nothing was updated, check whether the notification belongs
  // to this user. This also allows already-read notifications to be returned.
  if (result.count === 0) {
    const exists = await db.notification.findFirst({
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

  return db.notification.findFirstOrThrow({
    where: {
      id,
      userId,
    },
    select: notificationSelect,
  });
}
