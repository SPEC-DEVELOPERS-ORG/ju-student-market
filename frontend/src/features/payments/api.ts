import { apiRequest } from '../../shared/http'
import type { Payment } from './types'

const orderPath = (orderId: string) => '/orders/' + encodeURIComponent(orderId)

export function getOrderPayments(orderId: string, token: string) {
  return apiRequest<Payment[]>(orderPath(orderId) + '/payments', {}, token)
}

export function createPaymentIntent(orderId: string, token: string) {
  return apiRequest<unknown>(orderPath(orderId) + '/payment-intent', { method: 'POST' }, token)
}
