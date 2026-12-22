import type { AuthIdentity } from '../../shared/auth.js'
import { getDb } from '../../shared/db.js'
import { ApiError } from '../../shared/http.js'
import { TestPaymentProvider, type PaymentProvider } from './provider.js'

const PROVIDER_NAME = 'test'
let provider: PaymentProvider | undefined

function getProvider(): PaymentProvider {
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

  return db.payment.findMany({
    where: { orderId },
    orderBy: { createdAt: 'desc' },
    select: { id: true, amountMinor: true, currency: true, status: true, createdAt: true },
  })
}