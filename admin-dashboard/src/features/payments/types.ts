export type PaymentStatus = 'PENDING' | 'SUCCEEDED' | 'FAILED' | 'CANCELLED'

export interface AdminPayment {
  id: string
  orderId: string
  amountMinor: string
  currency: string
  status: PaymentStatus
  createdAt: string
  provider: string
  providerReference: string | null
}

export interface Page<T> {
  items: T[]
  page: number
  limit: number
  total: number
}