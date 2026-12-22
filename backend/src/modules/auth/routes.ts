import { Router } from 'express'

// ibnuwaba owns the auth API routes. Register only the paths in the API contract.
export const authRouter = Router()
import { Router } from 'express'

import { requireAuth } from '../../shared/auth.js'

import {
  businessRegister,
  login,
  logout,
  studentRegister
} from './controller.js'

export const authRouter = Router()

authRouter.post('/auth/register', studentRegister)

authRouter.post(
  '/auth/register-business',
  businessRegister
)

authRouter.post('/auth/login', login)

authRouter.post(
  '/auth/logout',
  requireAuth,
  logout
)