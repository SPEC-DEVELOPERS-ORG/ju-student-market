
import { getIdentity } from '../../shared/auth.js';
import { sendData } from '../../shared/http.js';

import {
  listNotifications,
  markNotificationRead,
} from './service.js';

import { parseNotificationId } from './validation.js';

type NotificationRequest = {
  params: Record<string, string>;
};

type NotificationResponse = Parameters<typeof sendData>[0];

type NotificationRequestHandler = (
  req: NotificationRequest,
  res: NotificationResponse
) => unknown;

type Request = NotificationRequest;
type RequestHandler = NotificationRequestHandler;
type Response = NotificationResponse;

export const getNotifications: RequestHandler = async (
  _req: Request,
  res: Response
) => {
  const { userId } = getIdentity(res);

  const notifications = await listNotifications(userId);

  return sendData(res, notifications);
};

export const readNotification: RequestHandler = async (
  req: Request,
  res: Response
) => {
  const { userId } = getIdentity(res);

  const notificationId = parseNotificationId(req.params.id);

  const notification = await markNotificationRead(
    userId,
    notificationId
  );

  return sendData(res, notification);
};
