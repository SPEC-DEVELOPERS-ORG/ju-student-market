
import { randomUUID } from 'node:crypto'
import { getDb } from '../../shared/db.js'
import { ApiError } from '../../shared/http.js'

const db = () => getDb()

const safeBusiness = {
  id: true,
  name: true,
  category: true,
  description: true,
  location: true,
  status: true,
  createdAt: true,
} as const

const safePackage = {
  id: true,
  name: true,
  durationDays: true,
  priceMinor: true,
  currency: true,
  placementRules: true,
  active: true,
} as const

function serializePackage<T extends { priceMinor: bigint }>(item: T) {
  return { ...item, priceMinor: item.priceMinor.toString() }
}

async function getOwnedBusiness(userId: string, businessId?: string) {
  const membership = await db().businessMember.findFirst({
    where: {
      userId,
      ...(businessId ? { businessId } : {}),
    },
    include: { business: true },
  })

  if (!membership) {
    throw new ApiError(404, 'BUSINESS_NOT_FOUND', 'Business application not found.')
  }

  return membership.business
}

async function getApprovedBusiness(userId: string) {
  const business = await getOwnedBusiness(userId)

  if (business.status !== 'VERIFIED') {
    throw new ApiError(
      403,
      'BUSINESS_NOT_APPROVED',
      'Your business must be approved before managing advertisements.',
    )
  }

  return business
}

export async function getMyApplications(userId: string) {
  const memberships = await db().businessMember.findMany({
    where: { userId },
    include: {
      business: {
        select: {
          ...safeBusiness,
          verifications: {
            orderBy: { createdAt: 'desc' },
            take: 1,
            select: {
              id: true,
              status: true,
              reviewReason: true,
              reviewedAt: true,
              createdAt: true,
            },
          },
        },
      },
    },
    orderBy: { business: { createdAt: 'desc' } },
  })

  return memberships.map((item) => item.business)
}

export async function submitBusinessApplication(
  userId: string,
  input: {
    name: string
    category: string
    description?: string
    location?: string
    evidenceStorageKey?: string
  },
) {
  const existing = await db().businessMember.findFirst({
    where: { userId },
  })

  if (existing) {
    throw new ApiError(
      409,
      'APPLICATION_EXISTS',
      'You already have a business application.',
    )
  }

  return db().$transaction(async (tx) => {
    const business = await tx.business.create({
      data: {
        name: input.name,
        category: input.category,
        description: input.description,
        location: input.location,
        status: 'PENDING',
      },
      select: safeBusiness,
    })

    await tx.businessMember.create({
      data: {
        businessId: business.id,
        userId,
      },
    })

    await tx.businessVerification.create({
      data: {
        businessId: business.id,
        status: 'PENDING',
        evidenceStorageKey: input.evidenceStorageKey,
      },
    })

    return business
  })
}

export async function getActivePackages() {
  const packages = await db().advertisementPackage.findMany({
    where: { active: true },
    select: safePackage,
    orderBy: { priceMinor: 'asc' },
  })

  return packages.map(serializePackage)
}

export async function getMyAdvertisements(userId: string) {
  const business = await getApprovedBusiness(userId)

  const advertisements = await db().advertisement.findMany({
    where: { businessId: business.id },
    include: {
      package: { select: safePackage },
      payments: {
        select: {
          id: true,
          status: true,
          amountMinor: true,
          currency: true,
          createdAt: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  })

  return advertisements.map((ad) => ({
    ...ad,
    package: serializePackage(ad.package),
    payments: ad.payments.map((payment) => ({
      ...payment,
      amountMinor: payment.amountMinor.toString(),
    })),
    mediaStorageKey: undefined,
  }))
}

export async function createAdvertisement(
  userId: string,
  input: {
    packageId: string
    title: string
    content: string
    mediaStorageKey?: string
  },
) {
  const business = await getApprovedBusiness(userId)

  const selectedPackage = await db().advertisementPackage.findFirst({
    where: {
      id: input.packageId,
      active: true,
    },
  })

  if (!selectedPackage) {
    throw new ApiError(404, 'PACKAGE_NOT_FOUND', 'Advertising package not found.')
  }

  return db().advertisement.create({
    data: {
      businessId: business.id,
      packageId: selectedPackage.id,
      title: input.title,
      content: input.content,
      mediaStorageKey: input.mediaStorageKey,
      status: 'PENDING_APPROVAL',
    },
    select: {
      id: true,
      title: true,
      content: true,
      status: true,
      startsAt: true,
      endsAt: true,
      createdAt: true,
      package: { select: safePackage },
    },
  })
}

export async function updateAdvertisement(
  userId: string,
  advertisementId: string,
  input: {
    title?: string
    content?: string
    packageId?: string
  },
) {
  const business = await getApprovedBusiness(userId)

  const advertisement = await db().advertisement.findFirst({
    where: {
      id: advertisementId,
      businessId: business.id,
    },
  })

  if (!advertisement) {
    throw new ApiError(404, 'ADVERTISEMENT_NOT_FOUND', 'Advertisement not found.')
  }

  if (advertisement.status !== 'PENDING_APPROVAL' &&
      advertisement.status !== 'REJECTED') {
    throw new ApiError(
      409,
      'CAMPAIGN_NOT_EDITABLE',
      'Only pending or rejected campaigns can be edited.',
    )
  }

  if (input.packageId) {
    const packageExists = await db().advertisementPackage.findFirst({
      where: { id: input.packageId, active: true },
    })

    if (!packageExists) {
      throw new ApiError(404, 'PACKAGE_NOT_FOUND', 'Package not found.')
    }
  }

  return db().advertisement.update({
    where: { id: advertisementId },
    data: {
      ...(input.title ? { title: input.title } : {}),
      ...(input.content ? { content: input.content } : {}),
      ...(input.packageId ? { packageId: input.packageId } : {}),
      status: 'PENDING_APPROVAL',
    },
    select: {
      id: true,
      title: true,
      content: true,
      status: true,
      createdAt: true,
    },
  })
}

export async function getCampaignMetrics(userId: string, advertisementId: string) {
  const business = await getApprovedBusiness(userId)

  const advertisement = await db().advertisement.findFirst({
    where: {
      id: advertisementId,
      businessId: business.id,
    },
    select: {
      id: true,
      title: true,
      status: true,
      startsAt: true,
      endsAt: true,
    },
  })

  if (!advertisement) {
    throw new ApiError(404, 'ADVERTISEMENT_NOT_FOUND', 'Advertisement not found.')
  }

  const [impressions, clicks] = await Promise.all([
    db().advertisementEvent.count({
      where: { advertisementId, type: 'IMPRESSION' },
    }),
    db().advertisementEvent.count({
      where: { advertisementId, type: 'CLICK' },
    }),
  ])

  return {
    advertisement,
    impressions,
    clicks,
    clickThroughRate: impressions > 0
      ? Number(((clicks / impressions) * 100).toFixed(2))
      : 0,
  }
}

export async function getPublicAdvertisements() {
  const now = new Date()

  const advertisements = await db().advertisement.findMany({
    where: {
      status: 'ACTIVE',
      startsAt: { lte: now },
      endsAt: { gt: now },
      business: { status: 'VERIFIED' },
      payments: { some: { status: 'SUCCEEDED' } },
    },
    select: {
      id: true,
      title: true,
      content: true,
      startsAt: true,
      endsAt: true,
      business: {
        select: {
          name: true,
          category: true,
          location: true,
        },
      },
    },
    orderBy: { startsAt: 'desc' },
  })

  return advertisements.map((ad) => ({
    ...ad,
    sponsored: true,
  }))
}

export async function listAdminBusinesses(status?: string) {
  const allowed = ['PENDING', 'VERIFIED', 'REJECTED', 'SUSPENDED']

  if (status && !allowed.includes(status)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid business status.')
  }

  return db().business.findMany({
    where: status ? { status: status as never } : {},
    select: {
      ...safeBusiness,
      verifications: {
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: {
          id: true,
          status: true,
          reviewReason: true,
          reviewedAt: true,
          createdAt: true,
        },
      },
      _count: { select: { advertisements: true } },
    },
    orderBy: { createdAt: 'desc' },
  })
}

export async function reviewBusiness(
  reviewerId: string,
  businessId: string,
  decision: 'APPROVE' | 'REJECT',
  reason?: string,
) {
  const business = await db().business.findUnique({
    where: { id: businessId },
  })

  if (!business) {
    throw new ApiError(404, 'BUSINESS_NOT_FOUND', 'Business not found.')
  }

  const status = decision === 'APPROVE' ? 'VERIFIED' : 'REJECTED'

  return db().$transaction(async (tx) => {
    const updated = await tx.business.update({
      where: { id: businessId },
      data: { status },
      select: safeBusiness,
    })

    await tx.businessVerification.create({
      data: {
        businessId,
        status,
        reviewerId,
        reviewReason: reason,
        reviewedAt: new Date(),
      },
    })

    await tx.auditLog.create({
      data: {
        actorId: reviewerId,
        action: decision === 'APPROVE'
          ? 'BUSINESS_APPROVED'
          : 'BUSINESS_REJECTED',
        targetType: 'BUSINESS',
        targetId: businessId,
        metadata: reason ? { reason } : undefined,
      },
    })

    return updated
  })
}

export async function listAdminPackages() {
  const items = await db().advertisementPackage.findMany({
    select: safePackage,
    orderBy: { createdAt: 'desc' },
  })

  return items.map(serializePackage)
}

export async function createAdminPackage(input: {
  name: string
  durationDays: number
  priceMinor: bigint
  currency: string
  placementRules: Record<string, unknown>
}) {
  const item = await db().advertisementPackage.create({
    data: {
      ...input,
      placementRules: input.placementRules,
    },
    select: safePackage,
  })

  return serializePackage(item)
}

export async function updateAdminPackage(
  packageId: string,
  input: {
    name?: string
    durationDays?: number
    priceMinor?: bigint
    currency?: string
    placementRules?: Record<string, unknown>
    active?: boolean
  },
) {
  const existing = await db().advertisementPackage.findUnique({
    where: { id: packageId },
  })

  if (!existing) {
    throw new ApiError(404, 'PACKAGE_NOT_FOUND', 'Package not found.')
  }

  const item = await db().advertisementPackage.update({
    where: { id: packageId },
    data: input,
    select: safePackage,
  })

  return serializePackage(item)
}

export async function listAdminAdvertisements(status?: string) {
  const statuses = [
    'PENDING_APPROVAL',
    'REJECTED',
    'AWAITING_PAYMENT',
    'SCHEDULED',
    'ACTIVE',
    'PAUSED',
    'EXPIRED',
    'CANCELLED',
  ]

  if (status && !statuses.includes(status)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid campaign status.')
  }

  return db().advertisement.findMany({
    where: status ? { status: status as never } : {},
    include: {
      business: { select: safeBusiness },
      package: { select: safePackage },
      payments: {
        select: {
          status: true,
          amountMinor: true,
          currency: true,
          createdAt: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  }).then((items) => items.map((item) => ({
    ...item,
    mediaStorageKey: undefined,
    package: serializePackage(item.package),
    payments: item.payments.map((payment) => ({
      ...payment,
      amountMinor: payment.amountMinor.toString(),
    })),
  })))
}

export async function moderateAdvertisement(
  adminId: string,
  advertisementId: string,
  action: 'APPROVE' | 'REJECT' | 'PAUSE',
  reason?: string,
) {
  const existing = await db().advertisement.findUnique({
    where: { id: advertisementId },
  })

  if (!existing) {
    throw new ApiError(404, 'ADVERTISEMENT_NOT_FOUND', 'Advertisement not found.')
  }

  let status: 'AWAITING_PAYMENT' | 'REJECTED' | 'PAUSED'

  if (action === 'APPROVE') {
    if (existing.status !== 'PENDING_APPROVAL') {
      throw new ApiError(409, 'INVALID_CAMPAIGN_STATE', 'Campaign is not awaiting approval.')
    }
    status = 'AWAITING_PAYMENT'
  } else if (action === 'REJECT') {
    status = 'REJECTED'
  } else {
    if (existing.status !== 'ACTIVE' && existing.status !== 'SCHEDULED') {
      throw new ApiError(409, 'INVALID_CAMPAIGN_STATE', 'Only active or scheduled campaigns can be paused.')
    }
    status = 'PAUSED'
  }

  return db().$transaction(async (tx) => {
    const updated = await tx.advertisement.update({
      where: { id: advertisementId },
      data: { status },
      select: {
        id: true,
        title: true,
        status: true,
        startsAt: true,
        endsAt: true,
      },
    })

    await tx.auditLog.create({
      data: {
        actorId: adminId,
        action: `ADVERTISEMENT_${action}`,
        targetType: 'ADVERTISEMENT',
        targetId: advertisementId,
        metadata: reason ? { reason } : undefined,
      },
    })

    return updated
  })
}
