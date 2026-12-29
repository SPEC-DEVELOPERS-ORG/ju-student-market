import { ApiError } from '../../shared/http.js'

export interface CreateOrderInput {
  productId: string
}

export interface SellerResponseInput {
  decision: 'ACCEPT' | 'DECLINE'
  reason?: string
}

export interface DeliveryInput {
  method: string
  trackingReference?: string
  evidenceStorageKey?: string
}

export interface OrderListQuery {
  page: number
  limit: number
}

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function invalid(fields: Record<string, string>): never {
  throw new ApiError(400, 'VALIDATION_ERROR', 'Please correct the highlighted fields.', fields)
}

export function parseOrderId(value: string | string[] | undefined): string {
  // Express 5 may type route params as string arrays; accept exactly one ID.
  const id = Array.isArray(value) ? value[0] : value
  if (!id || !uuidPattern.test(id)) invalid({ orderId: 'A valid order ID is required.' })
  return id
}

export function parseCreateOrder(body: unknown): CreateOrderInput {
  if (!body || typeof body !== 'object' || Array.isArray(body)) invalid({ body: 'A JSON object is required.' })
  const value = body as Record<string, unknown>
  if (Object.keys(value).some(key => key !== 'productId')) invalid({ body: 'Only productId is accepted.' })
  if (typeof value.productId !== 'string' || !uuidPattern.test(value.productId)) {
    invalid({ productId: 'A valid product ID is required.' })
  }
  return { productId: value.productId }
}

export function parseSellerResponse(body: unknown): SellerResponseInput {
  if (!body || typeof body !== 'object' || Array.isArray(body)) invalid({ body: 'A JSON object is required.' })
  const value = body as Record<string, unknown>
  if (Object.keys(value).some(key => !['decision', 'reason'].includes(key))) {
    invalid({ body: 'Only decision and reason are accepted.' })
  }
  if (value.decision !== 'ACCEPT' && value.decision !== 'DECLINE') {
    invalid({ decision: 'Choose ACCEPT or DECLINE.' })
  }
  if (value.reason !== undefined && (typeof value.reason !== 'string' || value.reason.trim().length > 500)) {
    invalid({ reason: 'Reason must be 500 characters or fewer.' })
  }
  // A decline explanation is optional; blank text is normalized to undefined.
  return {
    decision: value.decision,
    reason: typeof value.reason === 'string' && value.reason.trim() ? value.reason.trim() : undefined,
  }
}

// Delivery metadata is deliberately limited to references; uploaded evidence storage is handled separately.
export function parseDeliveryInput(body: unknown): DeliveryInput {
  if (!body || typeof body !== 'object' || Array.isArray(body)) invalid({ body: 'A JSON object is required.' })
  const value = body as Record<string, unknown>
  if (Object.keys(value).some(key => !['method', 'trackingReference', 'evidenceStorageKey'].includes(key))) {
    invalid({ body: 'Only method, trackingReference and evidenceStorageKey are accepted.' })
  }
  if (typeof value.method !== 'string' || !value.method.trim() || value.method.trim().length > 80) {
    invalid({ method: 'Delivery method is required and must be 80 characters or fewer.' })
  }
  for (const key of ['trackingReference', 'evidenceStorageKey'] as const) {
    const field = value[key]
    if (field !== undefined && (typeof field !== 'string' || field.trim().length > 255)) {
      invalid({ [key]: `${key} must be 255 characters or fewer.` })
    }
  }
  return {
    method: value.method.trim(),
    trackingReference: typeof value.trackingReference === 'string' && value.trackingReference.trim() ? value.trackingReference.trim() : undefined,
    evidenceStorageKey: typeof value.evidenceStorageKey === 'string' && value.evidenceStorageKey.trim() ? value.evidenceStorageKey.trim() : undefined,
  }
}

export function parseOrderListQuery(query: Record<string, unknown>): OrderListQuery {
  const pageRaw = query.page ?? '1'
  const limitRaw = query.limit ?? '20'
  const page = Number(pageRaw)
  const limit = Number(limitRaw)
  if (!Number.isInteger(page) || page < 1) invalid({ page: 'Page must be a positive integer.' })
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) invalid({ limit: 'Limit must be between 1 and 100.' })
  return { page, limit }
}
