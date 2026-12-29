import { Router } from 'express'

// Anwar Aliyi owns the payments API routes. Register only the paths in the API contract.
export const paymentsRouter = Router()

// Register the verified provider callback at "/" on this dedicated raw-body router.
export const paymentWebhookRouter = Router()
