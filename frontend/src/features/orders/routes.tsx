import type { RouteObject } from 'react-router-dom'
import { OrdersPage } from './pages/OrdersPage'
import { OrderDetailsPage } from './pages/OrderDetailsPage'
import { DeliveryPage } from './pages/DeliveryPage'

export const ordersRoutes: RouteObject[] = [
  { path: '/orders', element: <OrdersPage /> },
  { path: '/orders/:orderId', element: <OrderDetailsPage /> },
  { path: '/orders/:orderId/delivery', element: <DeliveryPage /> },
]
