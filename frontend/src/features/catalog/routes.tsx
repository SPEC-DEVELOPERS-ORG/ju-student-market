import type { RouteObject } from 'react-router-dom'
import { ProductsPage } from './pages/ProductsPage'
import { ProductDetailsPage } from './pages/ProductDetailsPage'
import { SellPage } from './pages/SellPage'
import { MyListingsPage } from './pages/MyListingsPage'
import { FavoritesPage } from './pages/FavoritesPage'

export const catalogRoutes: RouteObject[] = [
  { path: '/products', element: <ProductsPage /> },
  { path: '/products/:productId', element: <ProductDetailsPage /> },
  { path: '/sell', element: <SellPage /> },
  { path: '/my-listings', element: <MyListingsPage /> },
  { path: '/favorites', element: <FavoritesPage /> },
]
