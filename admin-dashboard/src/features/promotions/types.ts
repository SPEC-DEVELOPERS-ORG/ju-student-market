export type CampaignStatus =
  | 'PENDING_APPROVAL'
  | 'REJECTED'
  | 'AWAITING_PAYMENT'
  | 'SCHEDULED'
  | 'ACTIVE'
  | 'PAUSED'
  | 'EXPIRED'
  | 'CANCELLED'

export type PromotionPaymentStatus =
  | 'PENDING'
  | 'SUCCEEDED'
  | 'FAILED'
  | 'CANCELLED'

export interface PromotionPackage {
  id: string
  name: string
  durationDays: number
  /** Integer minor units serialized by the API as a string. */
  priceMinor: string
  currency: string
  placementRules: Record<string, unknown>
  active: boolean
  createdAt?: string
}

export interface PromotionProduct {
  id: string
  title: string
  status?: string
  seller?: {
    id?: string
    name?: string
  }
}

export interface PromotionPayment {
  id: string
  status: PromotionPaymentStatus
  amountMinor?: string
  currency?: string
  provider?: string
  createdAt?: string
}

export interface StudentPromotion {
  id: string
  status: CampaignStatus
  startsAt: string | null
  endsAt: string | null
  createdAt: string
  product?: PromotionProduct
  package?: PromotionPackage
  payments?: PromotionPayment[]
}

export interface PromotionListResponse {
  items: StudentPromotion[]
  page?: number
  limit?: number
  total?: number
}

export interface PromotionPackageListResponse {
  items: PromotionPackage[]
  page?: number
  limit?: number
  total?: number
}

export interface CreatePromotionPackageInput {
  name: string
  durationDays: number
  /** Integer minor units represented as a decimal string. */
  priceMinor: string
  currency: string
  placementRules: Record<string, unknown>
  active: boolean
}

export type UpdatePromotionPackageInput =
  Partial<CreatePromotionPackageInput>

/**
 * The API contract specifies approve/pause actions but does not
 * define the exact JSON property expected by the backend.
 *
 * This implementation sends { action: 'APPROVE' | 'PAUSE' }.
 * The backend controller must accept that shape.
 */
export type PromotionReviewAction = 'APPROVE' | 'PAUSE'

export interface UpdatePromotionInput {
  action: PromotionReviewAction
}