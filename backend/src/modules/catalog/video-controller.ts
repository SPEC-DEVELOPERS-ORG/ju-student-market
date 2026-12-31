import type { RequestHandler } from 'express'
import { getIdentity } from '../../shared/auth.js'
import { ApiError, sendData } from '../../shared/http.js'
import { parseProductId } from './validation.js'

import {
  addProductVideo,
  deleteProductVideo,
  listProductVideos,
} from './video-service.js'

const parseVideoType = (value: unknown) => {
  if (value !== 'PRIMARY' && value !== 'ADDITIONAL') {
    throw new ApiError(
      400,
      'INVALID_VIDEO_TYPE',
      'Video type must be PRIMARY or ADDITIONAL.',
    )
  }

  return value
}

const parseDuration = (value: unknown) => {
  const duration = Number(value)

  if (
    !Number.isInteger(duration) ||
    duration <= 0 ||
    duration > 600
  ) {
    throw new ApiError(
      400,
      'INVALID_VIDEO_DURATION',
      'Video duration must be between 1 and 600 seconds.',
    )
  }

  return duration
}

export const uploadProductVideo: RequestHandler = async (req, res) => {
  const identity = getIdentity(res)
  const productId = parseProductId(req.params.id)

  if (!req.file) {
    throw new ApiError(400, 'FILE_REQUIRED', 'Please select a video.')
  }

  const type = parseVideoType(req.body.type)
  const duration = parseDuration(req.body.durationSeconds)

  const requestId =
    req.body.requestId === undefined || req.body.requestId === ''
      ? undefined
      : parseProductId(req.body.requestId)

  const video = await addProductVideo(
    productId,
    identity.userId,
    req.file,
    type,
    duration,
    requestId,
  )

  sendData(res, video, 201)
}

export const getProductVideos: RequestHandler = async (req, res) => {
  const productId = parseProductId(req.params.id)
  const videos = await listProductVideos(productId)

  sendData(res, videos)
}

export const removeProductVideo: RequestHandler = async (req, res) => {
  const identity = getIdentity(res)
  const productId = parseProductId(req.params.id)
  const videoId = parseProductId(req.params.videoId)

  const result = await deleteProductVideo(
    productId,
    videoId,
    identity.userId,
  )

  sendData(res, result)
}