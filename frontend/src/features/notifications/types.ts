export interface NotificationRecord {
  id: string
  type: string
  payload: Record<string, unknown>
  readAt: string | null
  createdAt: string
}

export interface NotificationListResponse {
  items: NotificationRecord[]
  page?: number
  limit?: number
  total?: number
}

export type NotificationListResult =
  | NotificationRecord[]
  | NotificationListResponse