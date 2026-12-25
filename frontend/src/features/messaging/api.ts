import { apiRequest } from '../../shared/http'

import type {
  Conversation,
  CreateConversationInput,
  ListResult,
  Message,
  SendMessageInput,
} from './types'

function authOptions(
  _token: string,
  method = 'GET',
  body?: unknown,
): RequestInit {
  return {
    method,
    ...(body === undefined
      ? {}
      : { body: JSON.stringify(body) }),
  }
}

export function getConversations(
  token: string,
  signal?: AbortSignal,
) {
  return apiRequest<ListResult<Conversation>>(
    '/conversations',
    {
      ...authOptions(token),
      signal,
    },
    token,
  )
}

export function createConversation(
  token: string,
  input: CreateConversationInput,
) {
  return apiRequest<Conversation>(
    '/conversations',
    authOptions(token, 'POST', input),
    token,
  )
}

export function getMessages(
  token: string,
  conversationId: string,
  signal?: AbortSignal,
) {
  return apiRequest<ListResult<Message>>(
    `/conversations/${encodeURIComponent(conversationId)}/messages`,
    {
      ...authOptions(token),
      signal,
    },
    token,
  )
}

export function sendMessage(
  token: string,
  conversationId: string,
  input: SendMessageInput,
) {
  return apiRequest<Message>(
    `/conversations/${encodeURIComponent(conversationId)}/messages`,
    authOptions(token, 'POST', input),
    token,
  )
}

export function markConversationRead(
  token: string,
  conversationId: string,
) {
  return apiRequest<void>(
    `/conversations/${encodeURIComponent(conversationId)}/read`,
    {
      method: 'PATCH',
    },
    token,
  )
}

export function getItems<T>(
  result: ListResult<T>,
): T[] {
  return Array.isArray(result)
    ? result
    : result.items
}