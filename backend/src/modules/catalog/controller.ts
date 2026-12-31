
import type { RequestHandler } from 'express'
import { getIdentity } from '../../shared/auth.js'
import { sendData } from '../../shared/http.js'
import {
  createProduct,
  getProducts,
} from './service.js'
import {
  parseCreateProduct,
  parseProductQuery,
} from './validation.js'

export const listProducts: RequestHandler = async (req, res) => {
  const filters = parseProductQuery(req.query)
  const result = await getProducts(filters)

  sendData(res, result)
}

export const create: RequestHandler = async (req, res) => {
  const identity = getIdentity(res)
  const input = parseCreateProduct(req.body)

  const product = await createProduct(identity.userId, input)

  sendData(res, product, 201)
}
