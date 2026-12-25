import { randomUUID } from 'node:crypto';

import { getDb } from '../../shared/db.js';
import { ApiError } from '../../shared/http.js';
async function createNotification(
  userId: string,
  type: string,
  payload: object,
  tx: any
) {
  await tx.notification.create({
    data: {
      userId,
      type,
      payload,
    },
  });
}
import type {
  packageInput,
  promotionAction,
} from './validation.js';

type PackageInput = ReturnType<typeof packageInput>;
type ActionInput = ReturnType<typeof promotionAction>;

const packageSelect = {
  id: true,
  name: true,
  durationDays: true,
  priceMinor: true,
  currency: true,
  placementRules: true,
  active: true,
  createdAt: true,
} as const;

// Get available promotion packages
export async function listPackages() {
  await expirePromotions();

  return getDb().promotionPackage.findMany({
    where: {
      active: true,
    },
    orderBy: {
      priceMinor: 'asc',
    },
    select: packageSelect,
  });
}

// Request a product promotion
export async function requestPromotion(
  userId: string,
  productId: string,
  packageId: string
) {
  const db = getDb();

  const [product, pack] = await Promise.all([
    db.product.findUnique({
      where: { id: productId },
      select: {
        id: true,
        sellerId: true,
        status: true,
      },
    }),

    db.promotionPackage.findUnique({
      where: { id: packageId },
      select: packageSelect,
    }),
  ]);

  if (
    !product ||
    product.sellerId !== userId ||
    product.status !== 'PUBLISHED'
  ) {
    throw new ApiError(
      404,
      'PRODUCT_NOT_FOUND',
      'Your published product was not found.'
    );
  }

  if (!pack?.active) {
    throw new ApiError(
      404,
      'PACKAGE_NOT_AVAILABLE',
      'Promotion package is not available.'
    );
  }

  const active = await db.studentPromotion.findFirst({
    where: {
      productId,
      status: {
        in: [
          'PENDING_APPROVAL',
          'AWAITING_PAYMENT',
          'SCHEDULED',
          'ACTIVE',
        ],
      },
    },
  });

  if (active) {
    throw new ApiError(
      409,
      'PROMOTION_EXISTS',
      'This product already has a pending or active promotion.'
    );
  }

  return db.$transaction(async (tx) => {
    const promotion = await tx.studentPromotion.create({
      data: {
        productId,
        packageId,
        status: 'PENDING_APPROVAL',
      },

      include: {
        package: {
          select: packageSelect,
        },

        product: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    });

    // Payment is pending until the payment provider confirms it.
    await tx.promotionPayment.create({
      data: {
        promotionId: promotion.id,
        provider: 'PENDING_PROVIDER_SETUP',
        idempotencyKey: randomUUID(),
        amountMinor: pack.priceMinor,
        currency: pack.currency,
      },
    });

    await createNotification(
      userId,
      'PROMOTION',
      {
        promotionId: promotion.id,
        status: 'PENDING_APPROVAL',
      },
      tx
    );

    return promotion;
  });
}

// Student promotion history
export async function myPromotions(userId: string) {
  await expirePromotions();

  return getDb().studentPromotion.findMany({
    where: {
      product: {
        sellerId: userId,
      },
    },

    orderBy: {
      createdAt: 'desc',
    },

    include: {
      package: {
        select: packageSelect,
      },

      product: {
        select: {
          id: true,
          title: true,
          status: true,
        },
      },

      payments: {
        select: {
          id: true,
          status: true,
          amountMinor: true,
          currency: true,
          provider: true,
          createdAt: true,
        },
      },
    },
  });
}

// Admin package management
export async function adminPackages() {
  return getDb().promotionPackage.findMany({
    orderBy: {
      createdAt: 'desc',
    },
    select: packageSelect,
  });
}

export async function createPackage(input: PackageInput) {
  return getDb().promotionPackage.create({
    data: input,
    select: packageSelect,
  });
}

export async function updatePackage(
  packageId: string,
  input: Partial<PackageInput>
) {
  const exists = await getDb().promotionPackage.findUnique({
    where: {
      id: packageId,
    },
    select: {
      id: true,
    },
  });

  if (!exists) {
    throw new ApiError(
      404,
      'PACKAGE_NOT_FOUND',
      'Promotion package not found.'
    );
  }

  return getDb().promotionPackage.update({
    where: {
      id: packageId,
    },
    data: input,
    select: packageSelect,
  });
}

// Admin promotion list
export async function adminPromotions() {
  await expirePromotions();

  const rows = await getDb().studentPromotion.findMany({
    orderBy: {
      createdAt: 'desc',
    },

    include: {
      package: {
        select: packageSelect,
      },

      product: {
        select: {
          id: true,
          title: true,
          sellerId: true,
          seller: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },

      payments: {
        select: {
          id: true,
          status: true,
          provider: true,
          amountMinor: true,
          currency: true,

          events: {
            select: {
              id: true,
              verifiedAt: true,
              provider: true,
            },
          },
        },
      },
    },
  });

  return rows.map((row) => ({
    ...row,

    paymentVerified: row.payments.some(
      (payment) =>
        payment.status === 'SUCCEEDED' &&
        payment.events.length > 0
    ),
  }));
}

// Approve, reject or pause promotions
export async function reviewPromotion(
  promotionId: string,
  input: ActionInput,
  adminId: string
) {
  await expirePromotions();

  const db = getDb();

  return db.$transaction(async (tx) => {
    const promotion = await tx.studentPromotion.findUnique({
      where: {
        id: promotionId,
      },

      include: {
        product: {
          select: {
            sellerId: true,
          },
        },

        payments: {
          include: {
            events: true,
          },
        },
      },
    });

    if (!promotion) {
      throw new ApiError(
        404,
        'PROMOTION_NOT_FOUND',
        'Promotion not found.'
      );
    }

    let status = promotion.status;

    if (input.action === 'reject') {
      if (status !== 'PENDING_APPROVAL') {
        throw new ApiError(
          409,
          'INVALID_PROMOTION_STATE',
          'Only pending promotions can be rejected.'
        );
      }

      status = 'REJECTED';
    } else if (input.action === 'pause') {
      if (
        status !== 'ACTIVE' &&
        status !== 'SCHEDULED'
      ) {
        throw new ApiError(
          409,
          'INVALID_PROMOTION_STATE',
          'Only approved placements can be paused.'
        );
      }

      status = 'PAUSED';
    } else {
      if (status !== 'PENDING_APPROVAL') {
        throw new ApiError(
          409,
          'INVALID_PROMOTION_STATE',
          'Only pending promotions can be approved.'
        );
      }

      const verified = promotion.payments.some(
        (payment) =>
          payment.status === 'SUCCEEDED' &&
          payment.events.length > 0
      );

      status = verified ? 'ACTIVE' : 'AWAITING_PAYMENT';
    }

    const now = new Date();

    const updated = await tx.studentPromotion.update({
      where: {
        id: promotionId,
      },

      data: {
        status,

        ...(status === 'ACTIVE'
          ? {
              startsAt: now,

              endsAt: new Date(
                now.getTime() +
                  86400000 *
                    (
                      await tx.promotionPackage.findUniqueOrThrow({
                        where: {
                          id: promotion.packageId,
                        },
                        select: {
                          durationDays: true,
                        },
                      })
                    ).durationDays
              ),
            }
          : {}),
      },

      include: {
        package: {
          select: packageSelect,
        },

        product: {
          select: {
            id: true,
            title: true,
            sellerId: true,
          },
        },
      },
    });

    await createNotification(
      promotion.product.sellerId,
      'PROMOTION',
      {
        promotionId,
        status,
        reason: input.reason ?? null,
      },
      tx
    );

    return {
      ...updated,
      reviewedBy: adminId,
    };
  });
}

// Expire promotions
export async function expirePromotions() {
  return getDb().studentPromotion.updateMany({
    where: {
      status: 'ACTIVE',
      endsAt: {
        lte: new Date(),
      },
    },

    data: {
      status: 'EXPIRED',
    },
  });
}

// Shared helper for product catalog integration
export async function getActiveSponsoredProductIds() {
  await expirePromotions();

  const rows = await getDb().studentPromotion.findMany({
    where: {
      status: 'ACTIVE',

      startsAt: {
        lte: new Date(),
      },

      endsAt: {
        gt: new Date(),
      },
    },

    select: {
      productId: true,
    },
  });

  return rows.map((row) => row.productId);
}