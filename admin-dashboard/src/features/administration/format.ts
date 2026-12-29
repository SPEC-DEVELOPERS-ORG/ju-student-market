import type { DateRange } from './types'

export function recentRange(days = 30): DateRange {
  const today = new Date()
  today.setUTCHours(0, 0, 0, 0)
  const start = new Date(today)
  start.setUTCDate(start.getUTCDate() - days + 1)
  return { from: start.toISOString().slice(0, 10), to: today.toISOString().slice(0, 10) }
}

export function formatCount(value: number) {
  return value.toLocaleString('en-US')
}

export function formatMoney(minor: string, currency: string) {
  const precision = new Intl.NumberFormat('en-US', { style: 'currency', currency })
    .resolvedOptions().maximumFractionDigits ?? 2
  const amount = BigInt(minor)
  const scale = 10n ** BigInt(precision)
  const absolute = amount < 0n ? -amount : amount
  const whole = new Intl.NumberFormat('en-US').format(absolute / scale)
  const fraction = precision ? `.${(absolute % scale).toString().padStart(precision, '0')}` : ''
  return `${currency} ${amount < 0n ? '-' : ''}${whole}${fraction}`
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'UTC',
  }).format(new Date(value))
}

export function formatRange(range: DateRange) {
  const format = new Intl.DateTimeFormat('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
  })
  return `${format.format(new Date(range.from))} – ${format.format(new Date(range.to))}`
}

export function humanize(value: string) {
  return value.replaceAll('_', ' ').toLowerCase().replace(/^./, letter => letter.toUpperCase())
}
