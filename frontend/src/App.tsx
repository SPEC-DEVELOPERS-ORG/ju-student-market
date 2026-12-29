import { BrowserRouter, Link, useRoutes } from 'react-router-dom'
import type { RouteObject } from 'react-router-dom'
import { FeaturePlaceholder } from './shared/FeaturePlaceholder'
import { SessionProvider } from './shared/SessionProvider'
import { authRoutes } from './features/auth/routes'
import { studentsRoutes } from './features/students/routes'
import { catalogRoutes } from './features/catalog/routes'
import { messagingRoutes } from './features/messaging/routes'
import { notificationsRoutes } from './features/notifications/routes'
import { ordersRoutes } from './features/orders/routes'
import { disputesRoutes } from './features/disputes/routes'
import { paymentsRoutes } from './features/payments/routes'
import { promotionsRoutes } from './features/promotions/routes'
import { businessAdsRoutes } from './features/business-ads/routes'

const routes: RouteObject[] = [
  { path: '/', element: <FeaturePlaceholder title="JU Student Market" /> },
  ...authRoutes,
  ...studentsRoutes,
  ...catalogRoutes,
  ...messagingRoutes,
  ...notificationsRoutes,
  ...ordersRoutes,
  ...disputesRoutes,
  ...paymentsRoutes,
  ...promotionsRoutes,
  ...businessAdsRoutes,
  { path: '*', element: <FeaturePlaceholder title="Page not found" /> },
]

function AppRoutes() {
  return useRoutes(routes)
}

function App() {
  return (
    <SessionProvider>
      <BrowserRouter>
        <nav aria-label="Main navigation">
          <Link to="/">Home</Link>
          <Link to="/login">Sign in</Link>
          <Link to="/register">Register</Link>
          <Link to="/profile">Student profile</Link>
          <Link to="/products">Browse products</Link>
          <Link to="/sell">Sell</Link>
          <Link to="/messages">Messages</Link>
          <Link to="/notifications">Notifications</Link>
          <Link to="/orders">Orders</Link>
          <Link to="/payments">Payments</Link>
          <Link to="/promotions">Listing promotions</Link>
          <Link to="/business">Business advertising</Link>
        </nav>
        <AppRoutes />
      </BrowserRouter>
    </SessionProvider>
  )
}

export default App
