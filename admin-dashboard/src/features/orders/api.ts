import { apiRequest } from '../../shared/http'
import type { AdminOrderPage } from './types'

export function listAdminOrders(token: string, page = 1, signal?: AbortSignal) {
  return apiRequest<AdminOrderPage>(`/admin/orders?page=${page}&limit=25`, { signal }, token)
}
