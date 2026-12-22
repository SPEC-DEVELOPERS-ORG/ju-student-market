import type { AuditEntry, AuditFilters, AuditLogPage, DashboardData, DateRange, ReportsData, RevenueTotal, SettingsData } from './types'

const sampleEvents = [
  ['STUDENT_VERIFICATION_APPROVED', 'student', 'DEMO-ST-01482'],
  ['BUSINESS_APPLICATION_APPROVED', 'business', 'DEMO-BUS-027'],
  ['DISPUTE_RESOLVED', 'order', 'DEMO-ORD-873'],
  ['PROMOTION_APPROVED', 'promotion', 'DEMO-PROMO-014'],
  ['LISTING_PUBLISHED', 'product', 'DEMO-LST-902'],
  ['ADVERTISEMENT_APPROVED', 'advertisement', 'DEMO-AD-009'],
  ['LISTING_SUSPENDED', 'product', 'DEMO-LST-034'],
  ['STUDENT_VERIFICATION_REJECTED', 'student', 'DEMO-ST-01517'],
  ['PLATFORM_SETTING_UPDATED', 'platform_setting', 'DEMO-SETTING-01'],
]

function sampleLogs(): AuditEntry[] {
  const today = new Date()
  today.setUTCHours(12, 0, 0, 0)
  return sampleEvents.map(([action, targetType, targetId], index) => ({
    id: `demo-audit-${index + 1}`,
    action, targetType, targetId,
    actor: { id: 'demo-admin', name: 'Demo administrator' },
    createdAt: new Date(today.getTime() - index * 25 * 60_000).toISOString(),
  }))
}

function inRange(date: string, range: DateRange) {
  return date.slice(0, 10) >= range.from && date.slice(0, 10) <= range.to
}

function sampleRevenue(range: DateRange): RevenueTotal[] {
  const included = inRange(new Date().toISOString(), range)
  return [{
    currency: 'ETB',
    commissionMinor: included ? '13290000' : '0',
    promotionMinor: included ? '1872000' : '0',
    advertisementMinor: included ? '3294000' : '0',
    platformRevenueMinor: included ? '18456000' : '0',
    grossSalesMinor: included ? '369200000' : '0',
    refundsMinor: included ? '245000' : '0',
  }]
}

export function sampleDashboard(range: DateRange): DashboardData {
  return {
    range,
    metrics: { verifiedStudents: 12482, publishedListings: 8971, activeOrders: 2318, openDisputes: 46 },
    queues: { pendingStudentVerifications: 318, pendingBusinessApplications: 27, pendingPromotions: 14, pendingAdvertisements: 9 },
    revenue: sampleRevenue(range),
    recentActivity: sampleLogs().filter(row => inRange(row.createdAt, range)).slice(0, 8),
  }
}

export function sampleReports(range: DateRange): ReportsData {
  const included = inRange(new Date().toISOString(), range)
  return {
    range,
    revenue: sampleRevenue(range),
    orders: included ? [{ status: 'REQUESTED', count: 48 }, { status: 'DELIVERED', count: 17 }, { status: 'COMPLETED', count: 86 }] : [],
    listings: included ? [{ status: 'DRAFT', count: 12 }, { status: 'PUBLISHED', count: 62 }, { status: 'SOLD', count: 34 }] : [],
    verifications: included ? [{ status: 'PENDING', count: 29 }, { status: 'VERIFIED', count: 111 }, { status: 'REJECTED', count: 8 }] : [],
    promotions: included ? [{ status: 'PENDING_APPROVAL', count: 14 }, { status: 'ACTIVE', count: 26 }] : [],
    advertisements: included ? [{ status: 'PENDING_APPROVAL', count: 9 }, { status: 'ACTIVE', count: 17 }] : [],
  }
}

export function sampleAuditLogs(filters: AuditFilters): AuditLogPage {
  const matches = (value: string, query: string) => value.toLowerCase().includes(query.trim().toLowerCase())
  const items = sampleLogs().filter(row =>
    inRange(row.createdAt, filters) &&
    matches(row.action, filters.action) &&
    matches(row.targetType, filters.targetType) &&
    matches(`${row.action} ${row.targetType} ${row.targetId} ${row.actor?.name ?? ''}`, filters.q),
  )
  const start = (filters.page - 1) * filters.limit
  return { items: items.slice(start, start + filters.limit), total: items.length, page: filters.page, limit: filters.limit }
}

export const sampleSettings: SettingsData = {
  values: {
    platformName: 'JU Student Market',
    supportEmail: 'support@example.test',
    supportNotice: 'Contact the marketplace support team with questions about your account.',
  },
  updatedAt: null,
}
