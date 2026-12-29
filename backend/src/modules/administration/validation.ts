import { ApiError } from '../../shared/http.js'

export interface DateRange {
  from: string
  to: string
  start: Date
  end: Date
}

export interface AuditQuery extends DateRange {
  page: number
  limit: number
  q?: string
  action?: string
  targetType?: string
}

export interface PlatformSettings {
  platformName: string
  supportEmail: string
  supportNotice: string
}

function invalid(field: string, message: string): never {
  throw new ApiError(400, 'VALIDATION_ERROR', 'Please correct the highlighted fields.', {
    [field]: message,
  })
}

function dateValue(value: unknown, field: string): Date {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return invalid(field, 'Use a date in YYYY-MM-DD format.')
  }
  const date = new Date(`${value}T00:00:00.000Z`)
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    return invalid(field, 'Enter a valid calendar date.')
  }
  return date
}

const dayMs = 24 * 60 * 60 * 1000

export function parseDateRange(query: Record<string, unknown>): DateRange {
  const today = new Date()
  today.setUTCHours(0, 0, 0, 0)
  const lastDay = query.to === undefined ? today : dateValue(query.to, 'to')
  const start = query.from === undefined
    ? new Date(lastDay.getTime() - 29 * dayMs)
    : dateValue(query.from, 'from')
  const end = new Date(lastDay.getTime() + dayMs)
  if (start >= end) invalid('from', 'Start date must be on or before the end date.')
  if (end.getTime() - start.getTime() > 366 * dayMs) {
    invalid('from', 'Choose a date range of at most 366 days.')
  }
  return {
    from: start.toISOString().slice(0, 10),
    to: lastDay.toISOString().slice(0, 10),
    start,
    end,
  }
}

function positiveInt(value: unknown, field: string, fallback: number, max: number): number {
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

function optionalFilter(value: unknown, field: string, max: number): string | undefined {
  if (value === undefined) return undefined
  if (typeof value !== 'string' || value.length > max) {
    return invalid(field, `Enter up to ${max} characters.`)
  }
  return value.trim() || undefined
}

export function parseAuditQuery(query: Record<string, unknown>): AuditQuery {
  return {
    ...parseDateRange(query),
    page: positiveInt(query.page, 'page', 1, 1_000_000),
    limit: positiveInt(query.limit, 'limit', 20, 100),
    q: optionalFilter(query.q, 'q', 120),
    action: optionalFilter(query.action, 'action', 80),
    targetType: optionalFilter(query.targetType, 'targetType', 80),
  }
}

export const settingKeys = ['platformName', 'supportEmail', 'supportNotice'] as const

export function parseSettingsUpdate(body: unknown): Partial<PlatformSettings> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return invalid('settings', 'Provide a settings object.')
  }
  const input = body as Record<string, unknown>
  const keys = Object.keys(input)
  if (!keys.length || keys.some(key => !settingKeys.some(allowed => allowed === key))) {
    return invalid('settings', 'Provide only supported platform settings.')
  }

  const update: Partial<PlatformSettings> = {}
  for (const key of settingKeys) {
    if (!Object.hasOwn(input, key)) continue
    const value = input[key]
    if (typeof value !== 'string') invalid(key, 'Enter text.')
    const trimmed = value.trim()
    if (key === 'platformName' && (trimmed.length < 2 || trimmed.length > 80)) {
      invalid(key, 'Enter a name between 2 and 80 characters.')
    }
    if (key === 'supportEmail' && (trimmed.length > 254 || (trimmed && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)))) {
      invalid(key, 'Enter a valid email address or leave it blank.')
    }
    if (key === 'supportNotice' && trimmed.length > 500) {
      invalid(key, 'Enter up to 500 characters.')
    }
    update[key] = trimmed
  }
  return update
}
