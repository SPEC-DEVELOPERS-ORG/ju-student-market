
import { ApiError } from '../../shared/http.js'

export function requiredString(
  value: unknown,
  field: string,
  min = 1,
  max = 500,
): string {
  if (
    typeof value !== 'string' ||
    value.trim().length < min ||
    value.trim().length > max
  ) {
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      `Invalid ${field}.`,
      { [field]: `Must contain ${min}-${max} characters.` },
    )
  }

  return value.trim()
}

export function optionalString(
  value: unknown,
  field: string,
  max = 500,
): string | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined
  }

  if (typeof value !== 'string' || value.trim().length > max) {
    throw new ApiError(400, 'VALIDATION_ERROR', `Invalid ${field}.`)
  }

  return value.trim()
}

export function moneyMinor(value: unknown): bigint {
  if (
    typeof value !== 'string' ||
    !/^(0|[1-9]\d*)$/.test(value)
  ) {
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      'Price must be a non-negative integer minor-unit string.',
    )
  }

  const amount = BigInt(value)

  if (amount <= 0n || amount > 100_000_000_000n) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Price is outside the allowed range.')
  }

  return amount
}

export function positiveInteger(value: unknown, field: string, max: number): number {
  const number = Number(value)

  if (!Number.isInteger(number) || number < 1 || number > max) {
    throw new ApiError(400, 'VALIDATION_ERROR', `Invalid ${field}.`)
  }

  return number
}

export function objectBody(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'A JSON object is required.')
  }

  return value as Record<string, unknown>
}

export function decisionValue(value: unknown): 'APPROVE' | 'REJECT' {
  if (value !== 'APPROVE' && value !== 'REJECT') {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Decision must be APPROVE or REJECT.')
  }

  return value
}

export function campaignAction(
  value: unknown,
): 'APPROVE' | 'REJECT' | 'PAUSE' {
  if (value !== 'APPROVE' && value !== 'REJECT' && value !== 'PAUSE') {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid campaign action.')
  }

  return value
}
