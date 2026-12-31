import type { RequestHandler } from 'express'
import { getIdentity } from '../../shared/auth.js'
import { sendData } from '../../shared/http.js'
import { parseProductId } from './validation.js'

import {
  addFavorite,
  getFavorites,
  removeFavorite,
} from './favorite-service.js'

export const createFavorite: RequestHandler = async (req, res) => {
  const identity = getIdentity(res)
  const productId = parseProductId(req.params.id)

  const favorite = await addFavorite(
    identity.userId,
    productId,
  )

  sendData(res, favorite, 201)
}

export const listFavorites: RequestHandler = async (_req, res) => {
  const identity = getIdentity(res)

  const favorites = await getFavorites(identity.userId)

  sendData(res, favorites)
}

export const deleteFavorite: RequestHandler = async (req, res) => {
  const identity = getIdentity(res)
  const productId = parseProductId(req.params.id)

  const result = await removeFavorite(
    identity.userId,
    productId,
  )

  sendData(res, result)
}