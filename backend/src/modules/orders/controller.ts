import type { RequestHandler } from 'express'
import { getIdentity } from '../../shared/auth.js'
import { sendData } from '../../shared/http.js'
import {
  acceptDeliveredOrder, createOrder, getOrderForParticipant, listAllOrders, listMyOrders, recordDelivery, respondToOrder,
} from './service.js'
import { parseCreateOrder, parseDeliveryInput, parseOrderId, parseOrderListQuery, parseSellerResponse } from './validation.js'

export const create: RequestHandler = async (req, res) => {
  const identity = getIdentity(res)
  sendData(res, await createOrder(parseCreateOrder(req.body).productId, identity.userId), 201)
}

export const listMine: RequestHandler = async (req, res) => {
  const identity = getIdentity(res)
  sendData(res, await listMyOrders(identity.userId, parseOrderListQuery(req.query)))
}

export const getOne: RequestHandler = async (req, res) => {
  const identity = getIdentity(res)
  sendData(res, await getOrderForParticipant(parseOrderId(req.params.id), identity.userId))
}

export const sellerResponse: RequestHandler = async (req, res) => {
  const identity = getIdentity(res)
  sendData(res, await respondToOrder(
    parseOrderId(req.params.id), identity.userId, parseSellerResponse(req.body),
  ))
}

export const listAdmin: RequestHandler = async (req, res) => {
  sendData(res, await listAllOrders(parseOrderListQuery(req.query)))
}


export const delivery: RequestHandler = async (req, res) => {
  const identity = getIdentity(res)
  sendData(res, await recordDelivery(parseOrderId(req.params.id), identity.userId, parseDeliveryInput(req.body)))
}

export const acceptance: RequestHandler = async (req, res) => {
  const identity = getIdentity(res)
  sendData(res, await acceptDeliveredOrder(parseOrderId(req.params.id), identity.userId))
}
