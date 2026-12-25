export interface PromotionPackage {
  id: string
  name: string
  durationDays: number
  priceMinor: string
  currency: string
  placementRules: Record<string, unknown>
  active: boolean
}

export interface PromotionProduct {
  id: string
  title: string
}

export type PromotionStatus =
  | 'PENDING'
  | 'PENDING_APPROVAL'
  | 'AWAITING_PAYMENT'
  | 'SCHEDULED'
  | 'CANCELLED'
  | 'APPROVED'
  | 'ACTIVE'
  | 'PAUSED'
  | 'REJECTED'
  | 'EXPIRED'
  | string

export interface PromotionPayment {
  id: string
  status: string
  amountMinor?: string
  currency?: string
}

export interface StudentPromotion {
  id: string
  productId: string
  packageId: string
  status: PromotionStatus
  startsAt: string | null
  endsAt: string | null
  createdAt: string
  product?: PromotionProduct
  package?: PromotionPackage
  payments?: PromotionPayment[]
}

export interface CreatePromotionInput {
  packageId: string
}

export interface ListResponse<T> {
  items: T[]
  page?: number
  limit?: number
  total?: number
}

export type ListResult<T> =
  | T[]
  | ListResponse<T>