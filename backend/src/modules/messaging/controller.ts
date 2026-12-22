// Implement messaging request handlers here. Keep business rules in service.ts.
import type { RequestHandler } from 'express';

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
      parseId(req.params.id),
      getIdentity(res).userId
    )
  );
};

export const postMessage: RequestHandler = async (req, res) => {
  return sendData(
    res,
    await sendMessage(
      parseId(req.params.id),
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
      parseId(req.params.id),
      getIdentity(res).userId
    )
  );
};
