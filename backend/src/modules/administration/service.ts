import type { Prisma } from '../../generated/prisma/client.js'
import { getDb } from '../../shared/db.js'
import { ApiError } from '../../shared/http.js'
import { settingKeys, type AuditQuery, type DateRange, type PlatformSettings } from './validation.js'

export interface AuditEntry {
  actorId?: string
  action: string
  targetType: string
  targetId: string
  metadata?: Prisma.InputJsonValue
}

export function recordAudit(
  entry: AuditEntry,
  db: Pick<Prisma.TransactionClient, 'auditLog'> = getDb(),
) {
  return db.auditLog.create({ data: entry })
}

const auditSelect = {
  id: true,
  action: true,
  targetType: true,
  targetId: true,
  createdAt: true,
  actor: { select: { id: true, name: true } },
} satisfies Prisma.AuditLogSelect

type MoneyTotal = { currency: string; _sum: { amountMinor: bigint | null } }

async function revenueForRange(db: Prisma.TransactionClient, range: DateRange) {
  const createdAt = { gte: range.start, lt: range.end }
  const [sales, commissions, promotions, advertisements, refunds] = await Promise.all([
    db.payment.groupBy({
      by: ['currency'], where: { createdAt, status: 'SUCCEEDED' }, _sum: { amountMinor: true },
    }),
    db.commission.groupBy({
      by: ['currency'],
      where: { createdAt, order: { status: { notIn: ['CANCELLED', 'DECLINED', 'REFUNDED'] } } },
      _sum: { amountMinor: true },
    }),
    db.promotionPayment.groupBy({
      by: ['currency'], where: { createdAt, status: 'SUCCEEDED' }, _sum: { amountMinor: true },
    }),
    db.advertisementPayment.groupBy({
      by: ['currency'], where: { createdAt, status: 'SUCCEEDED' }, _sum: { amountMinor: true },
    }),
    db.refund.groupBy({
      by: ['currency'], where: { createdAt, status: 'SUCCEEDED' }, _sum: { amountMinor: true },
    }),
  ])

  const currencies = new Set([...sales, ...commissions, ...promotions, ...advertisements, ...refunds]
    .map(row => row.currency))
  if (!currencies.size) currencies.add('ETB')
  const amount = (rows: MoneyTotal[], currency: string) =>
    rows.find(row => row.currency === currency)?._sum.amountMinor ?? 0n

  return [...currencies].sort().map(currency => {
    const commissionMinor = amount(commissions, currency)
    const promotionMinor = amount(promotions, currency)
    const advertisementMinor = amount(advertisements, currency)
    return {
      currency,
      commissionMinor: commissionMinor.toString(),
      promotionMinor: promotionMinor.toString(),
      advertisementMinor: advertisementMinor.toString(),
      platformRevenueMinor: (commissionMinor + promotionMinor + advertisementMinor).toString(),
      grossSalesMinor: amount(sales, currency).toString(),
      refundsMinor: amount(refunds, currency).toString(),
    }
  })
}

export async function getDashboard(range: DateRange) {
  return getDb().$transaction(async db => {
    const [verifiedStudents, publishedListings, activeOrders, openDisputes,
      pendingStudentVerifications, pendingBusinessApplications, pendingPromotions,
      pendingAdvertisements, revenue, recentActivity] = await Promise.all([
      db.studentProfile.count({
        where: { verificationStatus: 'VERIFIED', user: { status: 'ACTIVE', role: 'STUDENT' } },
      }),
      db.product.count({ where: { status: 'PUBLISHED' } }),
      db.order.count({ where: { status: { in: [
        'REQUESTED', 'AWAITING_PAYMENT', 'PAID', 'PREPARING', 'IN_TRANSIT',
        'DELIVERED', 'ACCEPTED', 'DISPUTED',
      ] } } }),
      db.dispute.count({ where: { status: { in: ['OPEN', 'UNDER_REVIEW'] } } }),
      db.studentVerification.count({ where: { status: 'PENDING' } }),
      db.business.count({ where: { status: 'PENDING' } }),
      db.studentPromotion.count({ where: { status: 'PENDING_APPROVAL' } }),
      db.advertisement.count({ where: { status: 'PENDING_APPROVAL' } }),
      revenueForRange(db, range),
      db.auditLog.findMany({
        where: { createdAt: { gte: range.start, lt: range.end } },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: 8,
        select: auditSelect,
      }),
    ])

    return {
      range: { from: range.from, to: range.to },
      metrics: { verifiedStudents, publishedListings, activeOrders, openDisputes },
      queues: { pendingStudentVerifications, pendingBusinessApplications, pendingPromotions, pendingAdvertisements },
      revenue,
      recentActivity,
    }
  }, { isolationLevel: 'RepeatableRead' })
}

export async function getReports(range: DateRange) {
  return getDb().$transaction(async db => {
    const where = { createdAt: { gte: range.start, lt: range.end } }
    const [revenue, orders, listings, verifications, promotions, advertisements] = await Promise.all([
      revenueForRange(db, range),
      db.order.groupBy({ by: ['status'], where, _count: { _all: true }, orderBy: { status: 'asc' } }),
      db.product.groupBy({ by: ['status'], where, _count: { _all: true }, orderBy: { status: 'asc' } }),
      db.studentVerification.groupBy({ by: ['status'], where, _count: { _all: true }, orderBy: { status: 'asc' } }),
      db.studentPromotion.groupBy({ by: ['status'], where, _count: { _all: true }, orderBy: { status: 'asc' } }),
      db.advertisement.groupBy({ by: ['status'], where, _count: { _all: true }, orderBy: { status: 'asc' } }),
    ])
    const counts = (rows: { status: string; _count: { _all: number } }[]) =>
      rows.map(row => ({ status: row.status, count: row._count._all }))
    return {
      range: { from: range.from, to: range.to },
      revenue,
      orders: counts(orders),
      listings: counts(listings),
      verifications: counts(verifications),
      promotions: counts(promotions),
      advertisements: counts(advertisements),
    }
  }, { isolationLevel: 'RepeatableRead' })
}

export async function getAuditLogs(query: AuditQuery) {
  const where: Prisma.AuditLogWhereInput = {
    createdAt: { gte: query.start, lt: query.end },
    action: query.action ? { contains: query.action, mode: 'insensitive' } : undefined,
    targetType: query.targetType ? { contains: query.targetType, mode: 'insensitive' } : undefined,
  }
  if (query.q) {
    const contains = { contains: query.q, mode: 'insensitive' as const }
    const identifierContains = { contains: query.q.replace(/\s+/g, '_'), mode: 'insensitive' as const }
    where.OR = [
      { action: identifierContains }, { targetType: identifierContains }, { targetId: contains },
      { actor: { name: contains } },
    ]
  }
  return getDb().$transaction(async db => {
    const [items, total] = await Promise.all([
      db.auditLog.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        select: auditSelect,
      }),
      db.auditLog.count({ where }),
    ])
    return { items, page: query.page, limit: query.limit, total }
  }, { isolationLevel: 'RepeatableRead' })
}

const defaultSettings: PlatformSettings = {
  platformName: 'JU Student Market',
  supportEmail: '',
  supportNotice: '',
}

async function readSettings(db: Pick<Prisma.TransactionClient, 'platformSetting'>) {
  const stored = await db.platformSetting.findMany({
    where: { key: { in: [...settingKeys] } },
    select: { key: true, value: true, updatedAt: true },
  })
  const values = { ...defaultSettings }
  let updatedAt: Date | null = null
  for (const key of settingKeys) {
    const setting = stored.find(row => row.key === key)
    if (typeof setting?.value === 'string') {
      values[key] = setting.value
      if (!updatedAt || setting.updatedAt > updatedAt) updatedAt = setting.updatedAt
    }
  }
  return { values, updatedAt }
}

export function getSettings() {
  return readSettings(getDb())
}

export async function updateSettings(update: Partial<PlatformSettings>, actorId: string) {
  try {
    return await getDb().$transaction(async db => {
      const existing = await readSettings(db)
      for (const key of settingKeys) {
        const value = update[key]
        if (value === undefined || value === existing.values[key]) continue
        const setting = await db.platformSetting.upsert({
          where: { key },
          create: { key, value, updatedById: actorId },
          update: { value, updatedById: actorId },
          select: { id: true },
        })
        await recordAudit({
          actorId,
          action: 'PLATFORM_SETTING_UPDATED',
          targetType: 'platform_setting',
          targetId: setting.id,
          metadata: { key },
        }, db)
      }
      return readSettings(db)
    }, { isolationLevel: 'Serializable' })
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'P2034') {
      throw new ApiError(409, 'SETTINGS_CONFLICT', 'Settings changed at the same time. Refresh and try again.')
    }
    throw error
  }
}
