import type { RouteObject } from 'react-router-dom'
import { BusinessesPage } from './pages/BusinessesPage'
import { AdvertisementsPage } from './pages/AdvertisementsPage'

export const businessAdsRoutes: RouteObject[] = [
  { path: '/businesses', element: <BusinessesPage /> },
  { path: '/advertisements', element: <AdvertisementsPage /> },
]
