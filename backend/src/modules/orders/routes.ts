import { Router } from 'express'
import { requireAuth, requireRole, requireVerifiedStudent } from '../../shared/auth.js'
import { create, getOne, listAdmin, listMine, sellerResponse } from './controller.js'

export const ordersRouter = Router()

ordersRouter.post('/orders', requireVerifiedStudent, create)
ordersRouter.get('/orders', requireAuth, listMine)
ordersRouter.get('/orders/:id', requireAuth, getOne)
ordersRouter.patch('/orders/:id/seller-response', requireVerifiedStudent, sellerResponse)
ordersRouter.get('/admin/orders', requireRole('SUPER_ADMIN'), listAdmin)
