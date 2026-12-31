import { Router } from 'express'
import { requireVerifiedStudent } from '../../shared/auth.js'
import { create, listProducts } from './controller.js'

export const catalogRouter = Router()

catalogRouter.get('/products', listProducts)

catalogRouter.post(
  '/products',
  requireVerifiedStudent,
  create,
)
