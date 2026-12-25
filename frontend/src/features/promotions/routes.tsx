import type { RouteObject } from 'react-router-dom'
import { PromotionsPage } from './pages/PromotionsPage'

export const promotionsRoutes: RouteObject[] = [
  {
    path: '/promotions',
    element: <PromotionsPage />,
  },
]