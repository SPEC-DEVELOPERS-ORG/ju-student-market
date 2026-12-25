export interface PersonSummary {
  id: string
  name?: string
  displayName?: string
  fullName?: string
  email?: string
  avatarUrl?: string | null
  lastReadAt?: string | null
}

export interface ConversationProductContext {
  id: string
  title: string
  priceMinor?: string
  currency?: string
  status?: string
}

export interface ConversationOrderContext {
  id: string
  status?: string
  item?: {
    titleSnapshot: string
  } | null
}

export interface MessageAttachment {
  id: string
  fileName?: string
  mimeType?: string
  url?: string
  sizeBytes?: number
}

export interface Message {
  id: string
  conversationId: string
  senderId: string
  sender?: PersonSummary
  body: string
  attachments?: MessageAttachment[]
  createdAt: string
}

export interface Conversation {
  id: string
  participants: PersonSummary[]
  product?: ConversationProductContext | null
  order?: ConversationOrderContext | null

  // The newest message returned by the backend.
  latestMessage?: Message | null

  // Kept for compatibility with existing frontend code.
  lastMessage?: Message | null

  // Kept for compatibility with the backend response.
  messages?: Message[]

  // Number of unread incoming messages for the current user.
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