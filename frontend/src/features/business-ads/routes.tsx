import type { RouteObject } from 'react-router-dom'
import { BusinessPage } from './pages/BusinessPage'
import { BusinessApplicationPage } from './pages/BusinessApplicationPage'
import { AdvertisementsPage } from './pages/AdvertisementsPage'

export const businessAdsRoutes: RouteObject[] = [
  { path: '/business', element: <BusinessPage /> },
  { path: '/business/apply', element: <BusinessApplicationPage /> },
  { path: '/business/ads', element: <AdvertisementsPage /> },
]
