import type { RouteObject } from 'react-router-dom'
import { PaymentsPage } from './pages/PaymentsPage'
import { RefundsPage } from './pages/RefundsPage'
import { PayoutsPage } from './pages/PayoutsPage'
import { CommissionPage } from './pages/CommissionPage'

export const paymentsRoutes: RouteObject[] = [
  { path: '/payments', element: <PaymentsPage /> },
  { path: '/refunds', element: <RefundsPage /> },
  { path: '/payouts', element: <PayoutsPage /> },
  { path: '/commission', element: <CommissionPage /> },
]
