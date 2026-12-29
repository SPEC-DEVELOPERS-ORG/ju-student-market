import { apiRequest } from '../../shared/http'
import type { AuditFilters, AuditLogPage, DashboardData, DateRange, PlatformSettings, ReportsData, SettingsData } from './types'

function rangeParams(range: DateRange) {
  return new URLSearchParams({ from: range.from, to: range.to })
}

export function fetchDashboard(range: DateRange, token: string, signal: AbortSignal) {
  return apiRequest<DashboardData>(`/admin/dashboard?${rangeParams(range)}`, { signal }, token)
}

export function fetchReports(range: DateRange, token: string, signal: AbortSignal) {
  return apiRequest<ReportsData>(`/admin/reports?${rangeParams(range)}`, { signal }, token)
}

export function fetchAuditLogs(filters: AuditFilters, token: string, signal: AbortSignal) {
  const params = rangeParams(filters)
  params.set('page', String(filters.page))
  params.set('limit', String(filters.limit))
  if (filters.q) params.set('q', filters.q)
  if (filters.action) params.set('action', filters.action)
  if (filters.targetType) params.set('targetType', filters.targetType)
  return apiRequest<AuditLogPage>(`/admin/audit-logs?${params}`, { signal }, token)
}

export function fetchSettings(token: string, signal: AbortSignal) {
  return apiRequest<SettingsData>('/admin/settings', { signal }, token)
}

export function saveSettings(values: Partial<PlatformSettings>, token: string) {
  return apiRequest<SettingsData>('/admin/settings', {
    method: 'PATCH',
    body: JSON.stringify(values),
  }, token)
}
