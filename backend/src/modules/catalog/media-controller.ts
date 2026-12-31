
import type { RequestHandler } from 'express'
import { getIdentity } from '../../shared/auth.js'
import { sendData } from '../../shared/http.js'
import { ApiError } from '../../shared/http.js'
import {
  addProductImage,
  deleteProductImage,
  listProductImages,
} from './media-service.js'
import { parseProductId } from './validation.js'

export const uploadProductImage: RequestHandler = async (req, res) => {
  const identity = getIdentity(res)
  const productId = parseProductId(req.params.id)

  if (!req.file) {
    throw new ApiError(400, 'FILE_REQUIRED', 'Please select an image.')
  }

  const image = await addProductImage(
    productId,
    identity.userId,
    req.file,
  )

  sendData(res, image, 201)
}

export const getProductImages: RequestHandler = async (req, res) => {
  const productId = parseProductId(req.params.id)
  const images = await listProductImages(productId)

  sendData(res, images)
}

export const removeProductImage: RequestHandler = async (req, res) => {
  const identity = getIdentity(res)
  const productId = parseProductId(req.params.id)
  const imageId = parseProductId(req.params.imageId)

  const result = await deleteProductImage(
    productId,
    imageId,
    identity.userId,
  )

  sendData(res, result)
}
