
import type { RequestHandler } from 'express'
import { getIdentity } from '../../shared/auth.js'
import { sendData } from '../../shared/http.js'
import {
  createProduct,
  deleteProduct,
  getProducts,
  updateProduct,
} from './service.js'
import {
  parseCreateProduct,
  parseProductId,
  parseProductQuery,
  parseUpdateProduct,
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

export const update: RequestHandler = async (req, res) => {
  const identity = getIdentity(res)
  const productId = parseProductId(req.params.id)
  const input = parseUpdateProduct(req.body)

  const product = await updateProduct(
    productId,
    identity.userId,
    input,
  )

  sendData(res, product)
}

export const remove: RequestHandler = async (req, res) => {
  const identity = getIdentity(res)
  const productId = parseProductId(req.params.id)

  const result = await deleteProduct(
    productId,
    identity.userId,
  )

  sendData(res, result)
}
