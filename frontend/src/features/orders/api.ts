import { apiRequest } from '../../shared/http'
import type { Order, OrderPage, SellerResponse } from './types'

export function listOrders(token: string, page = 1, signal?: AbortSignal) {
  return apiRequest<OrderPage>(`/orders?page=${page}&limit=20`, { signal }, token)
}

export function getOrder(orderId: string, token: string, signal?: AbortSignal) {
  return apiRequest<Order>(`/orders/${encodeURIComponent(orderId)}`, { signal }, token)
}

export function createOrder(productId: string, token: string) {
  return apiRequest<Order>('/orders', {
    method: 'POST',
    body: JSON.stringify({ productId }),
  }, token)
}

export function respondToOrder(orderId: string, input: SellerResponse, token: string) {
  return apiRequest<Order>(`/orders/${encodeURIComponent(orderId)}/seller-response`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  }, token)
}


// Each seller submission advances one delivery milestone on the server.
export function updateDelivery(orderId: string, input: { method: string; trackingReference?: string; evidenceStorageKey?: string }, token: string) {
  return apiRequest<Order>(`/orders/${encodeURIComponent(orderId)}/delivery`, {
    method: 'POST', body: JSON.stringify(input),
  }, token)
}

// The buyer confirms receipt only after the seller has marked delivery complete.
export function acceptDelivery(orderId: string, token: string) {
  return apiRequest<Order>(`/orders/${encodeURIComponent(orderId)}/acceptance`, {
    method: 'POST', body: JSON.stringify({}),
  }, token)
}
