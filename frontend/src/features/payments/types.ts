export type PaymentStatus = 'PENDING' | 'SUCCEEDED' | 'FAILED' | 'CANCELLED'
export type PayoutStatus =
  | 'INELIGIBLE' | 'ELIGIBLE' | 'HELD' | 'PROCESSING' | 'PAID' | 'FAILED' | 'REVERSED'

export interface Payment {
  id: string
  orderId?: string
  amountMinor: string
  currency: string
  status: PaymentStatus
  createdAt: string
}

export interface Payout {
  id: string
  orderId: string
  amountMinor: string
  currency: string
  status: PayoutStatus
  createdAt: string
}

export interface Page<T> {
  items: T[]
  page: number
  limit: number
  total: number
}