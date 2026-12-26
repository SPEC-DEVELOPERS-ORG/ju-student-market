import { apiRequest } from '../../shared/http'
import type { Page, Payment, Payout } from './types'

const orderPath = (orderId: string) => '/orders/' + encodeURIComponent(orderId)

export function getOrderPayments(orderId: string, token: string) {
  return apiRequest<Payment[]>(orderPath(orderId) + '/payments', {}, token)
}

export function createPaymentIntent(orderId: string, token: string) {
  return apiRequest<unknown>(orderPath(orderId) + '/payment-intent', { method: 'POST' }, token)
}

export function getMyPayments(page: number, token: string) {
  return apiRequest<Page<Payment>>('/me/payments?page=' + page, {}, token)
}

export function getMyPayouts(page: number, token: string) {
  return apiRequest<Page<Payout>>('/me/payouts?page=' + page, {}, token)
}