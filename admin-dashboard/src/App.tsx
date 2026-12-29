import { BrowserRouter, useRoutes } from 'react-router-dom'
import type { RouteObject } from 'react-router-dom'
import { FeaturePlaceholder } from './shared/FeaturePlaceholder'
import { SessionProvider } from './shared/SessionProvider'
import { authRoutes } from './features/auth/routes'
import { studentsRoutes } from './features/students/routes'
import { catalogRoutes } from './features/catalog/routes'
import { ordersRoutes } from './features/orders/routes'
import { disputesRoutes } from './features/disputes/routes'
import { paymentsRoutes } from './features/payments/routes'
import { promotionsRoutes } from './features/promotions/routes'
import { businessAdsRoutes } from './features/business-ads/routes'
import { administrationRoutes } from './features/administration/routes'
import { AdminShell } from './features/administration/components'

const routes: RouteObject[] = [
  ...authRoutes,
  ...studentsRoutes,
  ...catalogRoutes,
  ...ordersRoutes,
  ...disputesRoutes,
  ...paymentsRoutes,
  ...promotionsRoutes,
  ...businessAdsRoutes,
  ...administrationRoutes,
  { path: '*', element: <FeaturePlaceholder title="Page not found" /> },
]

function AppRoutes() {
  return useRoutes(routes)
}

function App() {
  return (
    <SessionProvider>
      <BrowserRouter>
        <AdminShell>
          <AppRoutes />
        </AdminShell>
      </BrowserRouter>
    </SessionProvider>
  )
}

export default App
