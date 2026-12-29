import type { RequestHandler } from 'express'

import { getIdentity } from '../../shared/auth.js'
import { sendData } from '../../shared/http.js'

import {
  login as signIn,
  logout as signOut,
  registerBusiness,
  registerStudent
} from './service.js'

import {
  parseBusinessRegistration,
  parseLogin,
  parseStudentRegistration
} from './validation.js'

export const studentRegister: RequestHandler =
  async (req, res) => {
    const result = await registerStudent(
      parseStudentRegistration(req.body)
    )

    sendData(res, result, 201)
  }

export const businessRegister: RequestHandler =
  async (req, res) => {
    const result = await registerBusiness(
      parseBusinessRegistration(req.body)
    )

    sendData(res, result, 201)
  }

export const login: RequestHandler =
  async (req, res) => {
    const result = await signIn(
      parseLogin(req.body)
    )

    sendData(res, result)
  }

export const logout: RequestHandler =
  async (_req, res) => {
    await signOut(getIdentity(res).sessionId)
    res.status(204).end()
  }