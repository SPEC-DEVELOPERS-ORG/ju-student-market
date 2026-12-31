
import { ApiError } from '../../shared/http.js'
import type { ProductCondition } from '../../generated/prisma/client.js'
import type {
  CreateProductInput,
  ProductFilters,
  ProductSort,
  UpdateProductInput,
} from './service.js'

const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

const conditions: readonly ProductCondition[] = [
  'NEW',
  'LIKE_NEW',
  'GOOD',
  'FAIR',
  'POOR',
]

const sorts: readonly ProductSort[] = [
  'newest',
  'oldest',
  'price_asc',
  'price_desc',
]

function invalid(field: string, message: string): never {
  throw new ApiError(
    400,
    'VALIDATION_ERROR',
    'Please correct the highlighted fields.',
    { [field]: message },
  )
}

function positiveInt(
  value: unknown,
  field: string,
  fallback: number,
  max: number,
): number {
  if (value === undefined) return fallback

  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    return invalid(field, 'Enter a positive whole number.')
  }

  const number = Number(value)

  if (!Number.isSafeInteger(number) || number < 1 || number > max) {
    return invalid(field, `Enter a number between 1 and ${max}.`)
  }

  return number
}

function optionalFilter(
  value: unknown,
  field: string,
  max: number,
): string | undefined {
  if (value === undefined) return undefined

  if (typeof value !== 'string' || value.length > max) {
    return invalid(field, `Enter up to ${max} characters.`)
  }

  return value.trim() || undefined
}

function priceValue(
  value: unknown,
  field: string,
): string | undefined {
  if (value === undefined) return undefined

  if (
    typeof value !== 'string' ||
    !/^\d+$/.test(value) ||
    BigInt(value) > 9223372036854775807n
  ) {
    return invalid(field, 'Enter a valid non-negative integer price.')
  }

  return value
}

function requiredText(
  value: unknown,
  field: string,
  max: number,
): string {
  if (
    typeof value !== 'string' ||
    !value.trim() ||
    value.trim().length > max
  ) {
    return invalid(field, `Enter text up to ${max} characters.`)
  }

  return value.trim()
}

function optionalText(
  value: unknown,
  field: string,
  max: number,
): string | undefined {
  if (value === undefined) return undefined

  return requiredText(value, field, max)
}

function productCondition(value: unknown): ProductCondition {
  if (
    typeof value !== 'string' ||
    !conditions.includes(value as ProductCondition)
  ) {
    return invalid('condition', 'Choose a valid product condition.')
  }

  return value as ProductCondition
}

function validateProductId(value: string | string[] | undefined): string {
  if (typeof value !== 'string' || !uuidRegex.test(value)) {
    return invalid('id', 'Enter a valid product ID.')
  }

  return value
}

export function parseProductId(
  value: string | string[] | undefined,
): string {
  return validateProductId(value)
}

export function parseProductQuery(
  query: Record<string, unknown>,
): ProductFilters {
  const conditionValue = optionalFilter(query.condition, 'condition', 30)

  if (
    conditionValue !== undefined &&
    !conditions.includes(conditionValue as ProductCondition)
  ) {
    invalid('condition', 'Choose a valid product condition.')
  }

  const sortValue = optionalFilter(query.sort, 'sort', 30)

  if (
    sortValue !== undefined &&
    !sorts.includes(sortValue as ProductSort)
  ) {
    invalid('sort', 'Choose a supported sorting option.')
  }

  const minPriceMinor = priceValue(query.minPriceMinor, 'minPriceMinor')
  const maxPriceMinor = priceValue(query.maxPriceMinor, 'maxPriceMinor')

  if (
    minPriceMinor !== undefined &&
    maxPriceMinor !== undefined &&
    BigInt(minPriceMinor) > BigInt(maxPriceMinor)
  ) {
    invalid(
      'minPriceMinor',
      'Minimum price cannot exceed maximum price.',
    )
  }

  return {
    q: optionalFilter(query.q, 'q', 120),
    campusId: optionalFilter(query.campusId, 'campusId', 128),
    categoryId: optionalFilter(query.categoryId, 'categoryId', 128),
    condition: conditionValue as ProductCondition | undefined,
    minPriceMinor,
    maxPriceMinor,
    sort: sortValue as ProductSort | undefined,
    page: positiveInt(query.page, 'page', 1, 1000000),
    limit: positiveInt(query.limit, 'limit', 20, 100),
  }
}

export function parseCreateProduct(
  body: unknown,
): CreateProductInput {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    invalid('body', 'A valid product object is required.')
  }

  const data = body as Record<string, unknown>

  const allowedFields = [
    'categoryId',
    'campusId',
    'title',
    'description',
    'priceMinor',
    'condition',
  ]

  for (const key of Object.keys(data)) {
    if (!allowedFields.includes(key)) {
      invalid(key, 'This field is not allowed.')
    }
  }

  if (typeof data.categoryId !== 'string' || !uuidRegex.test(data.categoryId)) {
    invalid('categoryId', 'Enter a valid category ID.')
  }

  if (typeof data.campusId !== 'string' || !uuidRegex.test(data.campusId)) {
    invalid('campusId', 'Enter a valid campus ID.')
  }

  if (
    typeof data.priceMinor !== 'string' ||
    !/^\d+$/.test(data.priceMinor) ||
    BigInt(data.priceMinor) < 1n ||
    BigInt(data.priceMinor) > 9223372036854775807n
  ) {
    invalid('priceMinor', 'Enter a valid positive integer price.')
  }

  return {
    categoryId: data.categoryId,
    campusId: data.campusId,
    title: requiredText(data.title, 'title', 120),
    description: requiredText(data.description, 'description', 5000),
    priceMinor: data.priceMinor,
    condition: productCondition(data.condition),
  }
}

export function parseUpdateProduct(
  body: unknown,
): UpdateProductInput {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    invalid('body', 'A valid product object is required.')
  }

  const data = body as Record<string, unknown>

  const allowedFields = [
    'categoryId',
    'campusId',
    'title',
    'description',
    'priceMinor',
    'condition',
  ]

  for (const key of Object.keys(data)) {
    if (!allowedFields.includes(key)) {
      invalid(key, 'This field is not allowed.')
    }
  }

  if (Object.keys(data).length === 0) {
    invalid('body', 'Provide at least one field to update.')
  }

  const result: UpdateProductInput = {}

  if (data.categoryId !== undefined) {
    if (
      typeof data.categoryId !== 'string' ||
      !uuidRegex.test(data.categoryId)
    ) {
      invalid('categoryId', 'Enter a valid category ID.')
    }
    result.categoryId = data.categoryId
  }

  if (data.campusId !== undefined) {
    if (
      typeof data.campusId !== 'string' ||
      !uuidRegex.test(data.campusId)
    ) {
      invalid('campusId', 'Enter a valid campus ID.')
    }
    result.campusId = data.campusId
  }

  if (data.title !== undefined) {
    result.title = requiredText(data.title, 'title', 120)
  }

  if (data.description !== undefined) {
    result.description = requiredText(
      data.description,
      'description',
      5000,
    )
  }

  if (data.priceMinor !== undefined) {
    const price = priceValue(data.priceMinor, 'priceMinor')
    if (price === undefined || BigInt(price) < 1n) {
      invalid('priceMinor', 'Enter a valid positive integer price.')
    }
    result.priceMinor = price
  }

  if (data.condition !== undefined) {
    result.condition = productCondition(data.condition)
  }

  return result
}
