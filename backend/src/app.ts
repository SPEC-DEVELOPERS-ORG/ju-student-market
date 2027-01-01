
import express from 'express'
import { resolveSession } from './shared/auth.js'
import { errorHandler, notFound } from './shared/http.js'
import { authRouter } from './modules/auth/routes.js'
import { studentsRouter } from './modules/students/routes.js'
import { catalogRouter } from './modules/catalog/routes.js'
import { messagingRouter } from './modules/messaging/routes.js'
import { notificationsRouter } from './modules/notifications/routes.js'
import { ordersRouter } from './modules/orders/routes.js'
import { disputesRouter } from './modules/disputes/routes.js'
import {
  paymentsRouter,
  paymentWebhookRouter,
} from './modules/payments/routes.js'
import { promotionsRouter } from './modules/promotions/routes.js'
import { businessAdsRouter } from './modules/business-ads/routes.js'
import { administrationRouter } from './modules/administration/routes.js'

export const app = express()

app.disable('x-powered-by')

app.set('json replacer', (_key: string, value: unknown) =>
  typeof value === 'bigint' ? value.toString() : value,
)

app.use(
  '/api/v1/payments/webhook',
  express.raw({ type: '*/*' }),
  paymentWebhookRouter,
  notFound,
)

app.use(express.json())

// Serve uploaded product images and videos.
app.use(
  '/uploads',
  express.static('uploads'),
)

app.get('/api/v1/health', (_req, res) =>
  res.json({ status: 'ok' }),
)

app.use('/api/v1', resolveSession)

app.use(
  '/api/v1',
  authRouter,
  studentsRouter,
  catalogRouter,
  messagingRouter,
  notificationsRouter,
  ordersRouter,
  disputesRouter,
  paymentsRouter,
  promotionsRouter,
  businessAdsRouter,
  administrationRouter,
)

app.use(notFound)
app.use(errorHandler)
