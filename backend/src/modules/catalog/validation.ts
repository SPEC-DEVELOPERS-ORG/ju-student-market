
import { ApiError } from '../../shared/http.js'
import type { ProductCondition } from '../../generated/prisma/client.js'
import type {
  CreateProductInput,
  ProductFilters,
  ProductSort,
} from './service.js'

function invalid(field: string, message: string): never {
  throw new ApiError(
    400,
    'VALIDATION_ERROR',
    'Please correct the highlighted fields.',
    { [field]: message },
  )
}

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

  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    return invalid(field, 'Enter a valid non-negative integer price.')
  }

  if (BigInt(value) > 9223372036854775807n) {
    return invalid(field, 'The price is too large.')
  }

  return value
}

export function parseProductQuery(
  query: Record<string, unknown>,
): ProductFilters {
  const conditionValue = optionalFilter(
    query.condition,
    'condition',
    30,
  )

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

  const minPriceMinor = priceValue(
    query.minPriceMinor,
    'minPriceMinor',
  )

  const maxPriceMinor = priceValue(
    query.maxPriceMinor,
    'maxPriceMinor',
  )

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
  if (
    body === null ||
    typeof body !== 'object' ||
    Array.isArray(body)
  ) {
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

  const categoryId = data.categoryId
  const campusId = data.campusId
  const title = data.title
  const description = data.description
  const priceMinor = data.priceMinor
  const condition = data.condition

  if (
    typeof categoryId !== 'string' ||
    !uuidRegex.test(categoryId)
  ) {
    invalid('categoryId', 'Enter a valid category ID.')
  }

  if (
    typeof campusId !== 'string' ||
    !uuidRegex.test(campusId)
  ) {
    invalid('campusId', 'Enter a valid campus ID.')
  }

  if (
    typeof title !== 'string' ||
    !title.trim() ||
    title.trim().length > 120
  ) {
    invalid('title', 'Title is required and must not exceed 120 characters.')
  }

  if (
    typeof description !== 'string' ||
    !description.trim() ||
    description.trim().length > 5000
  ) {
    invalid(
      'description',
      'Description is required and must not exceed 5000 characters.',
    )
  }

  if (
    typeof priceMinor !== 'string' ||
    !/^\d+$/.test(priceMinor) ||
    BigInt(priceMinor) < 1n ||
    BigInt(priceMinor) > 9223372036854775807n
  ) {
    invalid('priceMinor', 'Enter a valid positive integer price.')
  }

  if (
    typeof condition !== 'string' ||
    !conditions.includes(condition as ProductCondition)
  ) {
    invalid('condition', 'Choose a valid product condition.')
  }

  return {
    categoryId,
    campusId,
    title: title.trim(),
    description: description.trim(),
    priceMinor,
    condition: condition as ProductCondition,
  }
}
