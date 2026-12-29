import type { RouteObject } from 'react-router-dom'
import { CheckoutPage } from './pages/CheckoutPage'
import { PaymentHistoryPage } from './pages/PaymentHistoryPage'

export const paymentsRoutes: RouteObject[] = [
  { path: '/orders/:orderId/payment', element: <CheckoutPage /> },
  { path: '/payments', element: <PaymentHistoryPage /> },
]
