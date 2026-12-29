import type { RouteObject } from 'react-router-dom'
import { DashboardPage } from './pages/DashboardPage'
import { ReportsPage } from './pages/ReportsPage'
import { AuditLogsPage } from './pages/AuditLogsPage'
import { SettingsPage } from './pages/SettingsPage'

export const administrationRoutes: RouteObject[] = [
  { path: '/', element: <DashboardPage /> },
  { path: '/reports', element: <ReportsPage /> },
  { path: '/audit-logs', element: <AuditLogsPage /> },
  { path: '/settings', element: <SettingsPage /> },
]
