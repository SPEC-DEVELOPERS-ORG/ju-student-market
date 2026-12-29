export interface DateRange {
  from: string
  to: string
}

export interface RevenueTotal {
  currency: string
  commissionMinor: string
  promotionMinor: string
  advertisementMinor: string
  platformRevenueMinor: string
  grossSalesMinor: string
  refundsMinor: string
}

export interface AuditEntry {
  id: string
  action: string
  targetType: string
  targetId: string
  createdAt: string
  actor: { id: string; name: string } | null
}

export interface DashboardData {
  range: DateRange
  metrics: {
    verifiedStudents: number
    publishedListings: number
    activeOrders: number
    openDisputes: number
  }
  queues: {
    pendingStudentVerifications: number
    pendingBusinessApplications: number
    pendingPromotions: number
    pendingAdvertisements: number
  }
  revenue: RevenueTotal[]
  recentActivity: AuditEntry[]
}

export interface StatusCount {
  status: string
  count: number
}

export interface ReportsData {
  range: DateRange
  revenue: RevenueTotal[]
  orders: StatusCount[]
  listings: StatusCount[]
  verifications: StatusCount[]
  promotions: StatusCount[]
  advertisements: StatusCount[]
}

export interface AuditFilters extends DateRange {
  q: string
  action: string
  targetType: string
  page: number
  limit: number
}

export interface AuditLogPage {
  items: AuditEntry[]
  page: number
  limit: number
  total: number
}

export interface PlatformSettings {
  platformName: string
  supportEmail: string
  supportNotice: string
}

export interface SettingsData {
  values: PlatformSettings
  updatedAt: string | null
}
