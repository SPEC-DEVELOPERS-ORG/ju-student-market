// Implement payments request handlers here. Keep business rules in service.ts.
import type { RequestHandler } from 'express'
import { getIdentity } from '../../shared/auth.js'
import { sendData } from '../../shared/http.js'
import { createPaymentIntent, listOrderPayments } from './service.js'
import { parseId } from './validation.js'

export const postPaymentIntent: RequestHandler = async (req, res) => {
  const payment = await createPaymentIntent(parseId(req.params.id), getIdentity(res).userId)
  sendData(res, payment, 201)
}

export const getOrderPayments: RequestHandler = async (req, res) => {
  sendData(res, await listOrderPayments(parseId(req.params.id), getIdentity(res)))
}