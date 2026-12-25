import { apiRequest } from '../../shared/http'
import type { NotificationListResult } from './types'

export function getNotifications(
  token: string,
  signal?: AbortSignal,
) {
  return apiRequest<NotificationListResult>(
    '/notifications',
    {
      method: 'GET',
      signal,
    },
    token,
  )
}

export function markNotificationRead(
  token: string,
  notificationId: string,
) {
  return apiRequest<void>(
    `/notifications/${encodeURIComponent(notificationId)}/read`,
    {
      method: 'PATCH',
    },
    token,
  )
}

export function getNotificationItems(
  result: NotificationListResult,
) {
  return Array.isArray(result) ? result : result.items
}