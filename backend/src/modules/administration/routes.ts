import { Router } from 'express'
import { requireRole } from '../../shared/auth.js'
import { auditLogs, dashboard, patchSettings, reports, settings } from './controller.js'

export const administrationRouter = Router()
const superAdmin = requireRole('SUPER_ADMIN')

administrationRouter.get('/admin/dashboard', superAdmin, dashboard)
administrationRouter.get('/admin/reports', superAdmin, reports)
administrationRouter.get('/admin/audit-logs', superAdmin, auditLogs)
administrationRouter.get('/admin/settings', superAdmin, settings)
administrationRouter.patch('/admin/settings', superAdmin, patchSettings)
