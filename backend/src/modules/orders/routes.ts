import { Router } from 'express'
import { requireAuth, requireRole, requireVerifiedStudent } from '../../shared/auth.js'
import { acceptance, create, delivery, getOne, listAdmin, listMine, sellerResponse } from './controller.js'

export const ordersRouter = Router()

ordersRouter.post('/orders', requireVerifiedStudent, create)
ordersRouter.get('/orders', requireAuth, listMine)
ordersRouter.get('/orders/:id', requireAuth, getOne)
ordersRouter.patch('/orders/:id/seller-response', requireVerifiedStudent, sellerResponse)
// Only a verified student seller can record the next delivery milestone.
ordersRouter.post('/orders/:id/delivery', requireVerifiedStudent, delivery)
// Buyer confirmation is an authenticated participant action; ownership is checked in the service.
ordersRouter.post('/orders/:id/acceptance', requireVerifiedStudent, acceptance)
ordersRouter.get('/admin/orders', requireRole('SUPER_ADMIN'), listAdmin)
