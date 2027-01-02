import { recordAudit } from '../administration/service.js'
import type { AuthIdentity } from '../../shared/auth.js'
import { getDb } from '../../shared/db.js'
import { ApiError } from '../../shared/http.js'
import { TestPaymentProvider, type PaymentProvider, type VerifiedEvent } from './provider.js'

const PROVIDER_NAME = 'test'
let provider: PaymentProvider | undefined

export function getProvider(): PaymentProvider {
  provider ??= new TestPaymentProvider(process.env.PAYMENT_WEBHOOK_SECRET ?? '')
  return provider
}

function toIntentResponse(p: {
  id: string
  providerReference: string | null
  amountMinor: bigint
  currency: string
  status: string
}) {
  const { id, providerReference, amountMinor, currency, status } = p
  return { id, providerReference, amountMinor: amountMinor.toString(), currency, status }
}

const orderNotFound = () => new ApiError(404, 'ORDER_NOT_FOUND', 'Order not found.')

export async function createPaymentIntent(orderId: string, buyerId: string) {
  const db = getDb()
  const order = await db.order.findUnique({ where: { id: orderId } })
  // Same response for a missing order and someone else's order.
  if (!order || order.buyerId !== buyerId) throw orderNotFound()
  if (order.status !== 'AWAITING_PAYMENT') {
    throw new ApiError(409, 'ORDER_NOT_PAYABLE', 'This order is not awaiting payment.')
  }

  const amountMinor = Number(order.amountMinor)
  if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) {
    throw new ApiError(409, 'INVALID_ORDER_AMOUNT', 'This order amount cannot be paid.')
  }

  // A new attempt is allowed only after earlier ones failed or were cancelled,
  // so double clicks and retries produce the same key.
  const closed = await db.payment.count({
    where: { orderId, status: { in: ['FAILED', 'CANCELLED'] } },
  })
  const idempotencyKey = "order:" + orderId + ":attempt:" + (closed + 1)

  await db.payment.createMany({
    data: [{
      orderId,
      provider: PROVIDER_NAME,
      idempotencyKey,
      amountMinor: order.amountMinor,
      currency: order.currency,
    }],
    skipDuplicates: true,
  })
  const payment = await db.payment.findUniqueOrThrow({ where: { idempotencyKey } })
  if (payment.status !== 'PENDING') {
    throw new ApiError(409, 'PAYMENT_ALREADY_PROCESSED', 'This payment was already processed.')
  }
  if (payment.providerReference) return toIntentResponse(payment)

  const intent = await getProvider().createIntent({
    idempotencyKey,
    amountMinor,
    currency: order.currency,
  })
  const updated = await db.payment.update({
    where: { id: payment.id },
    data: { providerReference: intent.reference },
  })
  return toIntentResponse(updated)
}

export async function listOrderPayments(orderId: string, identity: AuthIdentity) {
  const db = getDb()
  const order = await db.order.findUnique({
    where: { id: orderId },
    select: { buyerId: true, sellerId: true },
  })
  const allowed =
    order &&
    (identity.role === 'SUPER_ADMIN' ||
      order.buyerId === identity.userId ||
      order.sellerId === identity.userId)
  if (!allowed) throw orderNotFound()
  await checkPendingPayments(orderId)

  return db.payment.findMany({
    where: { orderId },
    orderBy: { createdAt: 'desc' },
    select: { id: true, amountMinor: true, currency: true, status: true, createdAt: true },
  })
}
export async function handlePaymentEvent(rawBody: Buffer, signature: string | undefined) {
  const event = getProvider().verifyWebhook(rawBody, signature)
  if (!event) throw new ApiError(400, 'INVALID_WEBHOOK', 'Webhook verification failed.')

  return applyPaymentEvent(event)
}

async function applyPaymentEvent(event: VerifiedEvent) {
  const current = event.status === 'succeeded' ? await getProvider().getStatus(event.reference) : null
  const confirmed = current?.status === 'succeeded'
  return getDb().$transaction(async (tx) => {
    const where = {
      provider_providerReference: { provider: PROVIDER_NAME, providerReference: event.reference },
    }
    const order = await tx.payment.findUnique({ where })
    const promotion = await tx.promotionPayment.findUnique({ where })
    const ad = await tx.advertisementPayment.findUnique({ where })
    const matches = [
      order ? { ...order, type: 'PAYMENT' as const, link: { paymentId: order.id } } : null,
      promotion ? { ...promotion, type: 'PROMOTION_PAYMENT' as const, link: { promotionPaymentId: promotion.id } } : null,
      ad ? { ...ad, type: 'ADVERTISEMENT_PAYMENT' as const, link: { advertisementPaymentId: ad.id } } : null,
    ].filter((m) => m !== null)

    if (matches.length !== 1) throw new ApiError(404, 'PAYMENT_NOT_FOUND', 'Payment not found.')
    const match = matches[0]
    if (BigInt(event.amountMinor) !== match.amountMinor) {
      throw new ApiError(409, 'PAYMENT_MISMATCH', 'Event does not match the payment.')
    }
    if (event.currency !== match.currency) {
      throw new ApiError(409, 'PAYMENT_MISMATCH', 'Event does not match the payment.')
    }

    const saved = await tx.paymentEvent.createMany({
      data: [{
        ...match.link,
        provider: PROVIDER_NAME,
        eventReference: event.eventId,
        eventType: event.status,
        verifiedAt: new Date(),
      }],
      skipDuplicates: true,
    })
    const late = confirmed && match.status === 'FAILED'
    if (saved.count === 0 && !late) return { received: true }
    if (event.status === 'pending') return { received: true }

    const status: 'SUCCEEDED' | 'FAILED' = event.status === 'succeeded' ? 'SUCCEEDED' : 'FAILED'
    if (order && status === 'SUCCEEDED') {
      const others = await tx.payment.count({
        where: { orderId: order.orderId, status: 'SUCCEEDED', id: { not: order.id } },
      })
      if (others > 0) {
        // Only one payment per order can be SUCCEEDED, so record and flag the extra one.
        let isNew = true
        if (confirmed) {
          const added = await tx.financialLedgerEntry.createMany({
            data: [{
              referenceType: 'PAYMENT', referenceId: order.id, entryType: 'DUPLICATE_COLLECTION',
              eventKey: 'payment:' + order.id + ':collected',
              amountMinor: order.amountMinor, currency: order.currency,
            }],
            skipDuplicates: true,
          })
          isNew = added.count === 1
        }
        if (isNew) {
          await recordAudit({
            action: 'PAYMENT_REVIEW_REQUIRED', targetType: 'PAYMENT', targetId: order.id,
            metadata: { eventId: event.eventId, confirmed, duplicate: true },
          }, tx)
        }
        return { received: true }
      }
    }

    const from: ('PENDING' | 'FAILED')[] = confirmed ? ['PENDING', 'FAILED'] : ['PENDING']
    const args = { where: { id: match.id, status: { in: from } }, data: { status } }
    const changed =
      match.type === 'PAYMENT' ? await tx.payment.updateMany(args)
      : match.type === 'PROMOTION_PAYMENT' ? await tx.promotionPayment.updateMany(args)
      : await tx.advertisementPayment.updateMany(args)

    if (changed.count === 1 && status === 'SUCCEEDED') {
      await tx.financialLedgerEntry.create({
        data: {
          referenceType: match.type,
          referenceId: match.id,
          entryType: 'PAYMENT_COLLECTED',
          eventKey: match.type.toLowerCase() + ':' + match.id + ':collected',
          amountMinor: match.amountMinor,
          currency: match.currency,
        },
      })
      // TODO: for order payments, call Tehdi's helper (AWAITING_PAYMENT -> PAID).
    }

    if ((status === 'SUCCEEDED' && match.status === 'FAILED')) {
      await recordAudit({
        action: 'PAYMENT_REVIEW_REQUIRED',
        targetType: match.type,
        targetId: match.id,
        metadata: { eventId: event.eventId, confirmed },
      }, tx)
    }

    await recordAudit({
      action: changed.count === 1 ? 'PAYMENT_' + status : 'PAYMENT_EVENT_IGNORED',
      targetType: match.type,
      targetId: match.id,
      metadata: { eventId: event.eventId, eventStatus: event.status },
    }, tx)
    return { received: true }
  })
}

const paymentFields = {
  id: true, orderId: true, amountMinor: true, currency: true, status: true, createdAt: true,
} as const

export async function listPayments(page: number, limit: number, buyerId?: string) {
  const db = getDb()
  const where = buyerId ? { order: { buyerId } } : {}
  const [items, total] = await db.$transaction([
    db.payment.findMany({
      where,
      select: buyerId ? paymentFields : { ...paymentFields, provider: true, providerReference: true },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.payment.count({ where }),
  ])
  return { items, page, limit, total }
}

export async function listPayouts(page: number, limit: number, sellerId: string) {
  const db = getDb()
  const where = { sellerId }
  const [items, total] = await db.$transaction([
    db.payout.findMany({
      where,
      select: paymentFields,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.payout.count({ where }),
  ])
  return { items, page, limit, total }
}

// Asks the provider about pending payments, in case a webhook never arrived.
async function checkPendingPayments(orderId: string) {
  const pending = await getDb().payment.findMany({
    where: { orderId, provider: PROVIDER_NAME, status: 'PENDING', providerReference: { not: null } },
  })
  for (const payment of pending) {
    try {
      const result = await getProvider().getStatus(payment.providerReference!)
      if (!result) continue
      if (result.status === 'pending') continue
      await applyPaymentEvent({ ...result, eventId: 'status:' + result.reference + ':' + result.status })
    } catch {
      // Keep the stored status if the provider cannot be checked.
      console.warn('Payment status check failed for ' + payment.id)
    }
  }
}

// Called by the promotions module after it has created the payment and checked ownership.
// Safe to call again: the same idempotency key gives the same provider reference.
export async function startPromotionPayment(paymentId: string) {
  const db = getDb()
  const payment = await db.promotionPayment.findUnique({ where: { id: paymentId } })
  if (!payment) throw new ApiError(404, 'PAYMENT_NOT_FOUND', 'Payment not found.')
  if (payment.status !== 'PENDING') {
    throw new ApiError(409, 'PAYMENT_ALREADY_PROCESSED', 'This payment was already processed.')
  }
  if (payment.providerReference) return { id: payment.id, providerReference: payment.providerReference }

  const amountMinor = Number(payment.amountMinor)
  if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) {
    throw new ApiError(409, 'INVALID_PAYMENT_AMOUNT', 'This amount cannot be paid.')
  }
  const intent = await getProvider().createIntent({
    idempotencyKey: payment.idempotencyKey,
    amountMinor,
    currency: payment.currency,
  })
  await db.promotionPayment.update({
    where: { id: payment.id },
    data: { provider: PROVIDER_NAME, providerReference: intent.reference },
  })
  return { id: payment.id, providerReference: intent.reference }
}

// Called by the business ads module after it has created the payment and checked ownership.
// Safe to call again: the same idempotency key gives the same provider reference.
export async function startAdvertisementPayment(paymentId: string) {
  const db = getDb()
  const payment = await db.advertisementPayment.findUnique({ where: { id: paymentId } })
  if (!payment) throw new ApiError(404, 'PAYMENT_NOT_FOUND', 'Payment not found.')
  if (payment.status !== 'PENDING') {
    throw new ApiError(409, 'PAYMENT_ALREADY_PROCESSED', 'This payment was already processed.')
  }
  if (payment.providerReference) return { id: payment.id, providerReference: payment.providerReference }

  const amountMinor = Number(payment.amountMinor)
  if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) {
    throw new ApiError(409, 'INVALID_PAYMENT_AMOUNT', 'This amount cannot be paid.')
  }
  const intent = await getProvider().createIntent({
    idempotencyKey: payment.idempotencyKey,
    amountMinor,
    currency: payment.currency,
  })
  await db.advertisementPayment.update({
    where: { id: payment.id },
    data: { provider: PROVIDER_NAME, providerReference: intent.reference },
  })
  return { id: payment.id, providerReference: intent.reference }
}
