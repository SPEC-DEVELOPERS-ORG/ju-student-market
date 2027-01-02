import { apiRequest } from '../../shared/http'
import type { AdminPayment, Page } from './types'

export function getAdminPayments(page: number, token: string) {
  return apiRequest<Page<AdminPayment>>('/admin/payments?page=' + page, {}, token)
}