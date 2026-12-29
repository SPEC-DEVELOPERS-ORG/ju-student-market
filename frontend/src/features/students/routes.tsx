import type { RouteObject } from 'react-router-dom'
import { ProfilePage } from './pages/ProfilePage'
import { VerificationPage } from './pages/VerificationPage'

export const studentsRoutes: RouteObject[] = [
  { path: '/profile', element: <ProfilePage /> },
  { path: '/verification', element: <VerificationPage /> },
]
