import { listPayments, listPayouts } from './service.js'
import { parsePagination } from './validation.js'
// Implement payments request handlers here. Keep business rules in service.ts.
import type { RequestHandler } from 'express'
import { getIdentity } from '../../shared/auth.js'
import { sendData } from '../../shared/http.js'
import { createPaymentIntent, handlePaymentEvent, listOrderPayments } from './service.js'
import { parseId } from './validation.js'

export const postPaymentIntent: RequestHandler = async (req, res) => {
  const payment = await createPaymentIntent(parseId(req.params.id), getIdentity(res).userId)
  sendData(res, payment, 201)
}

export const getOrderPayments: RequestHandler = async (req, res) => {
  sendData(res, await listOrderPayments(parseId(req.params.id), getIdentity(res)))
}
export const postPaymentWebhook: RequestHandler = async (req, res) => {
  const body = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0)
  sendData(res, await handlePaymentEvent(body, req.header('x-test-signature')))
}

export const getMyPayments: RequestHandler = async (req, res) => {
  const { page, limit } = parsePagination(req.query)
  sendData(res, await listPayments(page, limit, getIdentity(res).userId))
}

export const getMyPayouts: RequestHandler = async (req, res) => {
  const { page, limit } = parsePagination(req.query)
  sendData(res, await listPayouts(page, limit, getIdentity(res).userId))
}

export const getAdminPayments: RequestHandler = async (req, res) => {
  const { page, limit } = parsePagination(req.query)
  sendData(res, await listPayments(page, limit))
}
