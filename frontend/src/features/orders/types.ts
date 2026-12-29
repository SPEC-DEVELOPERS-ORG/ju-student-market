export type OrderStatus =
  | 'REQUESTED' | 'DECLINED' | 'AWAITING_PAYMENT' | 'PAID' | 'PREPARING'
  | 'IN_TRANSIT' | 'DELIVERED' | 'ACCEPTED' | 'DISPUTED' | 'COMPLETED'
  | 'CANCELLED' | 'REFUNDED'

export interface OrderHistoryEntry {
  id: string
  oldStatus: OrderStatus | null
  newStatus: OrderStatus
  reason: string | null
  createdAt: string
  actor: { id: string; name: string } | null
}

export interface DeliveryRecord {
  id: string
  method: string
  status: 'PENDING' | 'PREPARING' | 'IN_TRANSIT' | 'DELIVERED' | 'FAILED'
  trackingReference: string | null
  updatedAt: string
  events: Array<{
    id: string
    status: 'PENDING' | 'PREPARING' | 'IN_TRANSIT' | 'DELIVERED' | 'FAILED'
    evidenceStorageKey: string | null
    createdAt: string
    actor: { id: string; name: string } | null
  }>
}

export interface Order {
  id: string
  status: OrderStatus
  amountMinor: string
  currency: string
  createdAt: string
  updatedAt: string
  product: { id: string; title: string; condition: string; status: string }
  item: { title: string; priceMinor: string; condition: string } | null
  buyer: { id: string; name: string }
  seller: { id: string; name: string }
  statusHistory: OrderHistoryEntry[]
  delivery: DeliveryRecord | null
}

export interface OrderPage {
  items: Order[]
  page: number
  limit: number
  total: number
}

export interface SellerResponse {
  decision: 'ACCEPT' | 'DECLINE'
  reason?: string
}
