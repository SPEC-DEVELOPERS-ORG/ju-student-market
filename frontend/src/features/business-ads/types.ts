
export type VerificationStatus =
  | 'PENDING'
  | 'VERIFIED'
  | 'REJECTED'
  | 'SUSPENDED'

export type CampaignStatus =
  | 'PENDING_APPROVAL'
  | 'REJECTED'
  | 'AWAITING_PAYMENT'
  | 'SCHEDULED'
  | 'ACTIVE'
  | 'PAUSED'
  | 'EXPIRED'
  | 'CANCELLED'

export interface Business {
  id: string
  name: string
  category: string
  description: string | null
  location: string | null
  status: VerificationStatus
  createdAt: string
  verifications?: {
    id: string
    status: VerificationStatus
    reviewReason: string | null
    reviewedAt: string | null
    createdAt: string
  }[]
}

export interface AdvertisementPackage {
  id: string
  name: string
  durationDays: number
  priceMinor: string
  currency: string
  placementRules: Record<string, unknown>
  active: boolean
}

export interface Advertisement {
  id: string
  title: string
  content: string
  status: CampaignStatus
  startsAt: string | null
  endsAt: string | null
  createdAt: string
  package?: AdvertisementPackage
  payments?: {
    id?: string
    status: string
    amountMinor: string
    currency: string
    createdAt: string
  }[]
}

export interface CampaignMetrics {
  advertisement: {
    id: string
    title: string
    status: CampaignStatus
    startsAt: string | null
    endsAt: string | null
  }
  impressions: number
  clicks: number
  clickThroughRate: number
}

export interface PublicAdvertisement {
  id: string
  title: string
  content: string
  startsAt: string
  endsAt: string
  sponsored: true
  business: {
    name: string
    category: string
    location: string | null
  }
}
