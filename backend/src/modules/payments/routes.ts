import { requireRole } from '../../shared/auth.js'
import { getAdminPayments, getMyPayments, getMyPayouts } from './controller.js'
import { Router } from 'express'
import { requireAuth, requireVerifiedStudent } from '../../shared/auth.js'
import { getOrderPayments, postPaymentIntent, postPaymentWebhook } from './controller.js'

// Anwar Aliyi owns the payments API routes. Register only the paths in the API contract.
export const paymentsRouter = Router()

paymentsRouter.post('/orders/:id/payment-intent', requireVerifiedStudent, postPaymentIntent)
paymentsRouter.get('/orders/:id/payments', requireAuth, getOrderPayments)

// Register the verified provider callback at "/" on this dedicated raw-body router.
export const paymentWebhookRouter = Router()
paymentWebhookRouter.post('/', postPaymentWebhook)

paymentsRouter.get('/me/payments', requireVerifiedStudent, getMyPayments)
paymentsRouter.get('/me/payouts', requireVerifiedStudent, getMyPayouts)
paymentsRouter.get('/admin/payments', requireRole('SUPER_ADMIN'), getAdminPayments)
