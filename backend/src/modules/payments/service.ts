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
  return getDb().$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({
      where: {
        provider_providerReference: { provider: PROVIDER_NAME, providerReference: event.reference },
      },
    })
    if (!payment) throw new ApiError(404, 'PAYMENT_NOT_FOUND', 'Payment not found.')
    if (BigInt(event.amountMinor) !== payment.amountMinor || event.currency !== payment.currency) {
      throw new ApiError(409, 'PAYMENT_MISMATCH', 'Event does not match the payment.')
    }

    const saved = await tx.paymentEvent.createMany({
      data: [{
        paymentId: payment.id,
        provider: PROVIDER_NAME,
        eventReference: event.eventId,
        eventType: event.status,
        verifiedAt: new Date(),
      }],
      skipDuplicates: true,
    })
    if (saved.count === 0 || event.status === 'pending') return { received: true }

    const status = event.status === 'succeeded' ? 'SUCCEEDED' : 'FAILED'
    const changed = await tx.payment.updateMany({
      where: { id: payment.id, status: 'PENDING' },
      data: { status },
    })

    if (changed.count === 1 && status === 'SUCCEEDED') {
      await tx.financialLedgerEntry.create({
        data: {
          referenceType: 'PAYMENT',
          referenceId: payment.id,
          entryType: 'PAYMENT_COLLECTED',
          eventKey: 'payment:' + payment.id + ':collected',
          amountMinor: payment.amountMinor,
          currency: payment.currency,
        },
      })
      // TODO: call Tehdi's helper here to move the order AWAITING_PAYMENT -> PAID.
    }

    await recordAudit({
      action: changed.count === 1 ? 'PAYMENT_' + status : 'PAYMENT_EVENT_IGNORED',
      targetType: 'PAYMENT',
      targetId: payment.id,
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
