import type { RouteObject } from 'react-router-dom'
import { StudentsPage } from './pages/StudentsPage'
import { VerificationsPage } from './pages/VerificationsPage'
import { AcademicConfigPage } from './pages/AcademicConfigPage'

export const studentsRoutes: RouteObject[] = [
  { path: '/students', element: <StudentsPage /> },
  { path: '/verifications', element: <VerificationsPage /> },
  { path: '/academic-config', element: <AcademicConfigPage /> },
]
