import { ApiError } from '../../shared/http.js'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function parseId(value: unknown): string {
  if (typeof value !== 'string' || !UUID.test(value)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Please correct the highlighted fields.', {
      id: 'Invalid identifier.',
    })
  }
  return value
}

export function parsePagination(query: { page?: unknown; limit?: unknown }) {
  const page = Number(query.page ?? 1)
  const limit = Number(query.limit ?? 20)
  if ([!Number.isInteger(page), page < 1, page > 100000, !Number.isInteger(limit), limit < 1, limit > 100].includes(true)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Please correct the highlighted fields.', {
      page: 'Use a page of 1 or more and a limit from 1 to 100.',
    })
  }
  return { page, limit }
}
