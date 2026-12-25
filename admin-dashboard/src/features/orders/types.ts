export type OrderStatus =
  | 'REQUESTED' | 'DECLINED' | 'AWAITING_PAYMENT' | 'PAID' | 'PREPARING'
  | 'IN_TRANSIT' | 'DELIVERED' | 'ACCEPTED' | 'DISPUTED' | 'COMPLETED'
  | 'CANCELLED' | 'REFUNDED'

export interface AdminOrder {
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
  statusHistory: Array<{
    id: string
    oldStatus: OrderStatus | null
    newStatus: OrderStatus
    reason: string | null
    createdAt: string
    actor: { id: string; name: string } | null
  }>
}

export interface AdminOrderPage {
  items: AdminOrder[]
  page: number
  limit: number
  total: number
}
