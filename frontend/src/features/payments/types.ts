export type PaymentStatus = 'PENDING' | 'SUCCEEDED' | 'FAILED' | 'CANCELLED'

export interface Payment {
  id: string
  amountMinor: string
  currency: string
  status: PaymentStatus
  createdAt: string
}
