// Express types are declared locally so controllers do not depend on package-level type resolution.
type RequestHandler = (
  req: { body?: unknown; params?: Record<string, string> },
  res: any,
  next?: () => void
) => unknown;

import { getIdentity } from '../../shared/auth.js';
import { sendData } from '../../shared/http.js';

import {
  createConversation,
  listConversations,
  listMessages,
  markConversationRead,
  sendMessage,
} from './service.js';

import {
  parseConversation,
  parseId,
  parseMessage,
} from './validation.js';

export const getConversations: RequestHandler = async (_req, res) => {
  return sendData(
    res,
    await listConversations(getIdentity(res).userId)
  );
};

export const postConversation: RequestHandler = async (req, res) => {
  return sendData(
    res,
    await createConversation(
      getIdentity(res).userId,
      parseConversation(req.body)
    ),
    201
  );
};

export const getMessages: RequestHandler = async (req, res) => {
  return sendData(
    res,
    await listMessages(
      parseId(req.params?.id ?? ''),
      getIdentity(res).userId
    )
  );
};

export const postMessage: RequestHandler = async (req, res) => {
  return sendData(
    res,
    await sendMessage(
      parseId(req.params?.id ?? ''),
      getIdentity(res).userId,
      parseMessage(req.body)
    ),
    201
  );
};

export const readConversation: RequestHandler = async (req, res) => {
  return sendData(
    res,
    await markConversationRead(
      parseId(req.params?.id ?? ''),
      getIdentity(res).userId
    )
  );
};
