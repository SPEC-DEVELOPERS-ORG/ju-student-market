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

import { getIdentity } from '../../shared/auth.js';
import { sendData } from '../../shared/http.js';

import {
  listNotifications,
  markNotificationRead,
} from './service.js';

import { parseNotificationId } from './validation.js';

export const getNotifications: RequestHandler = async (_req: Request, res: Response) => {
  return sendData(
    res,
    await listNotifications(getIdentity(res).userId)
  );
};

export const readNotification: RequestHandler = async (req: Request, res: Response) => {
  return sendData(
    res,
    await markNotificationRead(
      getIdentity(res).userId,
      parseNotificationId(req.params.id)
    )
  );
};