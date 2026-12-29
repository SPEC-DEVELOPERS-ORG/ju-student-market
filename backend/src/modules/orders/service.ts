import type { OrderStatus, Prisma } from '../../generated/prisma/client.js'
import { getDb } from '../../shared/db.js'
import { ApiError } from '../../shared/http.js'
import type { DeliveryInput, OrderListQuery, SellerResponseInput } from './validation.js'

const orderInclude = {
  item: true,
  product: { select: { id: true, title: true, condition: true, status: true } },
  buyer: { select: { id: true, name: true } },
  seller: { select: { id: true, name: true } },
  delivery: { include: { events: { orderBy: { createdAt: 'asc' as const }, select: { id: true, status: true, evidenceStorageKey: true, createdAt: true, actor: { select: { id: true, name: true } } } } } },
  statusHistory: {
    orderBy: { createdAt: 'asc' as const },
    select: {
      id: true, oldStatus: true, newStatus: true, reason: true, createdAt: true,
      actor: { select: { id: true, name: true } },
    },
  },
} satisfies Prisma.OrderInclude

type OrderWithRelations = Prisma.OrderGetPayload<{ include: typeof orderInclude }>

function toOrderDto(order: OrderWithRelations) {
  return {
    id: order.id,
    status: order.status,
    amountMinor: order.amountMinor.toString(),
    currency: order.currency.trim(),
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
    product: order.product,
    item: order.item ? {
      title: order.item.titleSnapshot,
      priceMinor: order.item.priceMinorSnapshot.toString(),
      condition: order.item.conditionSnapshot,
    } : null,
    buyer: order.buyer,
    seller: order.seller,
    delivery: order.delivery ? {
      id: order.delivery.id, method: order.delivery.method, status: order.delivery.status,
      trackingReference: order.delivery.trackingReference, updatedAt: order.delivery.updatedAt.toISOString(),
      events: order.delivery.events.map(event => ({ id: event.id, status: event.status, evidenceStorageKey: event.evidenceStorageKey, createdAt: event.createdAt.toISOString(), actor: event.actor })),
    } : null,
    statusHistory: order.statusHistory.map(entry => ({
      id: entry.id,
      oldStatus: entry.oldStatus,
      newStatus: entry.newStatus,
      reason: entry.reason,
      createdAt: entry.createdAt.toISOString(),
      actor: entry.actor,
    })),
  }
}

function isPrismaCode(error: unknown, code: string): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === code
}

export async function createOrder(productId: string, buyerId: string) {
  try {
    const order = await getDb().$transaction(async tx => {
      const product = await tx.product.findUnique({
        where: { id: productId },
        select: {
          id: true, sellerId: true, title: true, priceMinor: true,
          currency: true, condition: true, status: true,
        },
      })
      if (!product) throw new ApiError(404, 'PRODUCT_NOT_FOUND', 'The requested product was not found.')
      if (product.sellerId === buyerId) throw new ApiError(403, 'OWN_PRODUCT', 'You cannot request your own product.')
      if (product.status !== 'PUBLISHED') {
        throw new ApiError(409, 'PRODUCT_UNAVAILABLE', 'This product is not currently available for requests.')
      }
      if (product.priceMinor <= 0n) throw new ApiError(409, 'INVALID_PRODUCT_PRICE', 'This product cannot be ordered at its current price.')

      return tx.order.create({
        data: {
          buyerId,
          sellerId: product.sellerId,
          productId: product.id,
          amountMinor: product.priceMinor,
          currency: product.currency,
          status: 'REQUESTED',
          item: { create: {
            titleSnapshot: product.title,
            priceMinorSnapshot: product.priceMinor,
            conditionSnapshot: product.condition,
          } },
          statusHistory: { create: {
            oldStatus: null,
            newStatus: 'REQUESTED',
            actorId: buyerId,
            reason: 'Buyer submitted an order request.',
          } },
        },
        include: orderInclude,
      })
    }, { isolationLevel: 'Serializable' })
    return toOrderDto(order)
  } catch (error) {
    if (isPrismaCode(error, 'P2034')) {
      throw new ApiError(409, 'ORDER_CONFLICT', 'The product changed while your request was being submitted. Please try again.')
    }
    throw error
  }
}

export async function listMyOrders(userId: string, query: OrderListQuery) {
  const where: Prisma.OrderWhereInput = { OR: [{ buyerId: userId }, { sellerId: userId }] }
  const db = getDb()
  const [orders, total] = await Promise.all([
    db.order.findMany({
      where,
      include: orderInclude,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    db.order.count({ where }),
  ])
  return { items: orders.map(toOrderDto), page: query.page, limit: query.limit, total }
}

export async function getOrderForParticipant(orderId: string, userId: string) {
  const order = await getDb().order.findFirst({
    where: { id: orderId, OR: [{ buyerId: userId }, { sellerId: userId }] },
    include: orderInclude,
  })
  if (!order) throw new ApiError(404, 'ORDER_NOT_FOUND', 'The order was not found.')
  return toOrderDto(order)
}

export async function listAllOrders(query: OrderListQuery) {
  const db = getDb()
  const [orders, total] = await Promise.all([
    db.order.findMany({
      include: orderInclude,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    db.order.count(),
  ])
  return { items: orders.map(toOrderDto), page: query.page, limit: query.limit, total }
}

export async function respondToOrder(orderId: string, sellerId: string, input: SellerResponseInput) {
  try {
    const order = await getDb().$transaction(async tx => {
      const current = await tx.order.findUnique({ where: { id: orderId } })
      if (!current) throw new ApiError(404, 'ORDER_NOT_FOUND', 'The order was not found.')
      if (current.sellerId !== sellerId) throw new ApiError(403, 'ORDER_SELLER_ONLY', 'Only the product seller can respond to this request.')
      if (current.status !== 'REQUESTED') {
        throw new ApiError(409, 'ORDER_ALREADY_PROCESSED', 'This order request has already been processed.')
      }

      if (input.decision === 'DECLINE') {
        const changed = await tx.order.updateMany({
          where: { id: orderId, sellerId, status: 'REQUESTED' },
          data: { status: 'DECLINED' },
        })
        if (changed.count !== 1) throw new ApiError(409, 'ORDER_ALREADY_PROCESSED', 'This order request has already been processed.')
        await tx.orderStatusHistory.create({ data: {
          orderId, oldStatus: 'REQUESTED', newStatus: 'DECLINED', actorId: sellerId,
          reason: input.reason ?? 'Seller declined the request.',
        } })
      } else {
        const reserved = await tx.product.updateMany({
          where: { id: current.productId, status: 'PUBLISHED' },
          data: { status: 'RESERVED' },
        })
        if (reserved.count !== 1) {
          throw new ApiError(409, 'PRODUCT_ALREADY_RESERVED', 'Another request has already reserved this product.')
        }

        const changed = await tx.order.updateMany({
          where: { id: orderId, sellerId, status: 'REQUESTED' },
          data: { status: 'AWAITING_PAYMENT' },
        })
        if (changed.count !== 1) throw new ApiError(409, 'ORDER_ALREADY_PROCESSED', 'This order request has already been processed.')
        await tx.orderStatusHistory.create({ data: {
          orderId, oldStatus: 'REQUESTED', newStatus: 'AWAITING_PAYMENT', actorId: sellerId,
          reason: 'Seller accepted the request and reserved the product.',
        } })

        const competing = await tx.order.findMany({
          where: { productId: current.productId, id: { not: orderId }, status: 'REQUESTED' },
          select: { id: true },
        })
        if (competing.length) {
          const competingIds = competing.map(item => item.id)
          await tx.order.updateMany({
            where: { id: { in: competingIds }, status: 'REQUESTED' },
            data: { status: 'DECLINED' },
          })
          await tx.orderStatusHistory.createMany({
            data: competing.map(item => ({
              orderId: item.id,
              oldStatus: 'REQUESTED' as const,
              newStatus: 'DECLINED' as const,
              actorId: sellerId,
              reason: 'Another buyer request was accepted and the product is now reserved.',
            })),
          })
        }
      }

      return tx.order.findUniqueOrThrow({ where: { id: orderId }, include: orderInclude })
    }, { isolationLevel: 'Serializable' })
    return toOrderDto(order)
  } catch (error) {
    if (isPrismaCode(error, 'P2034') || isPrismaCode(error, 'P2002')) {
      throw new ApiError(409, 'PRODUCT_ALREADY_RESERVED', 'Another request has already reserved this product.')
    }
    throw error
  }
}


/**
 * Seller-driven delivery state machine. One call advances exactly one milestone:
 * PAID -> PREPARING -> IN_TRANSIT -> DELIVERED. All writes share one transaction.
 */
export async function recordDelivery(orderId: string, sellerId: string, input: DeliveryInput) {
  const order = await getDb().$transaction(async tx => {
    const current = await tx.order.findUnique({ where: { id: orderId }, include: { delivery: true } })
    if (!current) throw new ApiError(404, 'ORDER_NOT_FOUND', 'The order was not found.')
    if (current.sellerId !== sellerId) throw new ApiError(403, 'ORDER_SELLER_ONLY', 'Only the seller can update delivery.')

    const next = current.status === 'PAID' ? 'PREPARING'
      : current.status === 'PREPARING' ? 'IN_TRANSIT'
      : current.status === 'IN_TRANSIT' ? 'DELIVERED' : null
    if (!next) throw new ApiError(409, 'INVALID_DELIVERY_STATE', 'Delivery can only advance for a paid order that has not yet been delivered.')

    let deliveryId = current.delivery?.id
    if (!current.delivery) {
      const created = await tx.deliveryRecord.create({ data: {
        orderId, method: input.method, status: 'PREPARING', trackingReference: input.trackingReference,
      } })
      deliveryId = created.id
    } else {
      // Keep the original delivery method; allow the seller to update a tracking reference.
      await tx.deliveryRecord.update({ where: { id: current.delivery.id }, data: {
        status: next, trackingReference: input.trackingReference ?? current.delivery.trackingReference,
      } })
    }

    await tx.deliveryEvent.create({ data: {
      deliveryId: deliveryId!, actorId: sellerId, status: next,
      evidenceStorageKey: input.evidenceStorageKey,
    } })
    const changed = await tx.order.updateMany({ where: { id: orderId, status: current.status }, data: { status: next } })
    if (changed.count !== 1) throw new ApiError(409, 'ORDER_STATE_CONFLICT', 'The order changed. Refresh and try again.')
    await tx.orderStatusHistory.create({ data: {
      orderId, oldStatus: current.status, newStatus: next, actorId: sellerId,
      reason: `Seller updated delivery to ${next.toLowerCase().replaceAll('_', ' ')}.`,
    } })
    return tx.order.findUniqueOrThrow({ where: { id: orderId }, include: orderInclude })
  }, { isolationLevel: 'Serializable' })
  return toOrderDto(order)
}

/** Buyer confirmation is permitted only after the seller records DELIVERED. */
export async function acceptDeliveredOrder(orderId: string, buyerId: string) {
  const order = await getDb().$transaction(async tx => {
    const current = await tx.order.findUnique({ where: { id: orderId }, include: { delivery: true } })
    if (!current) throw new ApiError(404, 'ORDER_NOT_FOUND', 'The order was not found.')
    if (current.buyerId !== buyerId) throw new ApiError(403, 'ORDER_BUYER_ONLY', 'Only the buyer can confirm delivery.')
    if (current.status !== 'DELIVERED' || current.delivery?.status !== 'DELIVERED') {
      throw new ApiError(409, 'DELIVERY_NOT_CONFIRMED', 'The seller must mark the order delivered before buyer acceptance.')
    }
    const changed = await tx.order.updateMany({ where: { id: orderId, buyerId, status: 'DELIVERED' }, data: { status: 'ACCEPTED' } })
    if (changed.count !== 1) throw new ApiError(409, 'ORDER_STATE_CONFLICT', 'The order changed. Refresh and try again.')
    await tx.orderStatusHistory.create({ data: {
      orderId, oldStatus: 'DELIVERED', newStatus: 'ACCEPTED', actorId: buyerId,
      reason: 'Buyer confirmed receipt of the product.',
    } })
    return tx.order.findUniqueOrThrow({ where: { id: orderId }, include: orderInclude })
  }, { isolationLevel: 'Serializable' })
  return toOrderDto(order)
}

const allowedTransitions: Partial<Record<OrderStatus, readonly OrderStatus[]>> = {
  REQUESTED: ['DECLINED', 'AWAITING_PAYMENT'],
  AWAITING_PAYMENT: ['PAID', 'CANCELLED'],
  PAID: ['PREPARING'],
  PREPARING: ['IN_TRANSIT'],
  IN_TRANSIT: ['DELIVERED'],
  DELIVERED: ['ACCEPTED', 'DISPUTED'],
  ACCEPTED: ['COMPLETED', 'REFUNDED'],
  DISPUTED: ['ACCEPTED', 'REFUNDED'],
}

export interface TransitionOrderStatusInput {
  orderId: string
  expectedStatus: OrderStatus
  newStatus: OrderStatus
  actorId?: string
  reason?: string
}

/**
 * Shared transactional handoff for payments and later order modules.
 * The caller must pass its current Prisma transaction client. A false result
 * means the order was missing or no longer had the expected status.
 */
export async function transitionOrderStatus(
  tx: Prisma.TransactionClient,
  input: TransitionOrderStatusInput,
): Promise<boolean> {
  if (!allowedTransitions[input.expectedStatus]?.includes(input.newStatus)) {
    throw new ApiError(400, 'INVALID_ORDER_TRANSITION', `Transition ${input.expectedStatus} to ${input.newStatus} is not permitted.`)
  }
  const current = await tx.order.findUnique({
    where: { id: input.orderId },
    select: { productId: true },
  })
  if (!current) return false

  const updated = await tx.order.updateMany({
    where: { id: input.orderId, status: input.expectedStatus },
    data: { status: input.newStatus },
  })
  if (updated.count !== 1) return false

  // Keep the product lifecycle in the same transaction as the order lifecycle.
  if (input.newStatus === 'CANCELLED' || input.newStatus === 'COMPLETED') {
    const productStatus = input.newStatus === 'CANCELLED' ? 'PUBLISHED' : 'SOLD'
    const productUpdate = await tx.product.updateMany({
      where: { id: current.productId, status: 'RESERVED' },
      data: { status: productStatus },
    })
    if (productUpdate.count !== 1) {
      throw new ApiError(409, 'PRODUCT_STATE_CONFLICT', 'The product availability changed before the order transition could be completed.')
    }
  }

  await tx.orderStatusHistory.create({ data: {
    orderId: input.orderId,
    oldStatus: input.expectedStatus,
    newStatus: input.newStatus,
    actorId: input.actorId,
    reason: input.reason,
  } })
  return true
}
