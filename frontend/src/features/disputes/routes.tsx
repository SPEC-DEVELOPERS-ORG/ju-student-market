import type { RouteObject } from 'react-router-dom'
import { DisputePage } from './pages/DisputePage'
import { OpenDisputePage } from './pages/OpenDisputePage'
import { ReviewPage } from './pages/ReviewPage'

export const disputesRoutes: RouteObject[] = [
  { path: '/disputes/:disputeId', element: <DisputePage /> },
  { path: '/orders/:orderId/dispute', element: <OpenDisputePage /> },
  { path: '/orders/:orderId/review', element: <ReviewPage /> },
]
