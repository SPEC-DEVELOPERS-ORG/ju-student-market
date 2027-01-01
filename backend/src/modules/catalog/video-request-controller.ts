import type { RequestHandler } from 'express'
import { getIdentity } from '../../shared/auth.js'
import { ApiError, sendData } from '../../shared/http.js'
import { parseProductId } from './validation.js'
import {
  createVideoRequest,
  declineVideoRequest,
  listSellerVideoRequests,
} from './video-request-service.js'

export const createRequest: RequestHandler = async (req, res) => {
  const identity = getIdentity(res)
  const productId = parseProductId(req.params.id)

  const message = req.body?.message

  if (message !== undefined && typeof message !== 'string') {
    throw new ApiError(400, 'INVALID_MESSAGE', 'Message must be text.')
  }

  if (typeof message === 'string' && message.length > 500) {
    throw new ApiError(
      400,
      'MESSAGE_TOO_LONG',
      'Message cannot exceed 500 characters.',
    )
  }

  const request = await createVideoRequest(
    productId,
    identity.userId,
    message,
  )

  sendData(res, request, 201)
}

export const listRequests: RequestHandler = async (_req, res) => {
  const identity = getIdentity(res)
  const requests = await listSellerVideoRequests(identity.userId)

  sendData(res, requests)
}

export const declineRequest: RequestHandler = async (req, res) => {
  const identity = getIdentity(res)
  const requestId = parseProductId(req.params.requestId)

  const request = await declineVideoRequest(
    requestId,
    identity.userId,
  )

  sendData(res, request)
}