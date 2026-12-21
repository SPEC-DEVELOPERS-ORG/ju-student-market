import type { RouteObject } from 'react-router-dom'
import { ProductsPage } from './pages/ProductsPage'
import { CategoriesPage } from './pages/CategoriesPage'

export const catalogRoutes: RouteObject[] = [
  { path: '/products', element: <ProductsPage /> },
  { path: '/categories', element: <CategoriesPage /> },
]
