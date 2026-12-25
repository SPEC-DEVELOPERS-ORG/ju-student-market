export interface PersonSummary {
  id: string
  name?: string
  displayName?: string
  fullName?: string
  avatarUrl?: string | null
}

export interface ConversationProductContext {
  id: string
  title: string
  priceMinor?: string
  currency?: string
}

export interface ConversationOrderContext {
  id: string
  status?: string
}

export interface MessageAttachment {
  id: string
  fileName?: string
  mimeType?: string
  url?: string
}

export interface Message {
  id: string
  conversationId: string
  senderId: string
  body: string
  attachments?: MessageAttachment[]
  createdAt: string
}

export interface Conversation {
  id: string
  participants: PersonSummary[]
  product?: ConversationProductContext | null
  order?: ConversationOrderContext | null
  latestMessage?: Message | null
  lastMessage?: Message | null
  unreadCount?: number
  createdAt: string
  updatedAt?: string
}

export interface CreateConversationInput {
  productId?: string
  orderId?: string
}

export interface SendMessageInput {
  body: string
}

export interface ListResponse<T> {
  items: T[]
  page?: number
  limit?: number
  total?: number
}

export type ListResult<T> = T[] | ListResponse<T>