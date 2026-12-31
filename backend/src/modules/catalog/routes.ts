import { Router } from 'express'
import { requireVerifiedStudent } from '../../shared/auth.js'

import {
  create,
  listProducts,
  remove,
  update,
} from './controller.js'

import {
  getProductImages,
  removeProductImage,
  uploadProductImage,
} from './media-controller.js'

import {
  getProductVideos,
  removeProductVideo,
  uploadProductVideo,
} from './video-controller.js'

import {
  createRequest,
  declineRequest,
  listRequests,
} from './video-request-controller.js'

import {
  createFavorite,
  deleteFavorite,
  listFavorites,
} from './favorite-controller.js'

import {
  productImageUpload,
  productVideoUpload,
} from './upload.js'

export const catalogRouter = Router()

// PRODUCTS
catalogRouter.get('/products', listProducts)

catalogRouter.post('/products', requireVerifiedStudent, create)
catalogRouter.patch('/products/:id', requireVerifiedStudent, update)
catalogRouter.delete('/products/:id', requireVerifiedStudent, remove)

// PRODUCT IMAGES
catalogRouter.get('/products/:id/images', getProductImages)

catalogRouter.post(
  '/products/:id/images',
  requireVerifiedStudent,
  productImageUpload.single('file'),
  uploadProductImage,
)

catalogRouter.delete(
  '/products/:id/images/:imageId',
  requireVerifiedStudent,
  removeProductImage,
)

// PRODUCT VIDEOS
catalogRouter.get('/products/:id/videos', getProductVideos)

catalogRouter.post(
  '/products/:id/videos',
  requireVerifiedStudent,
  productVideoUpload.single('file'),
  uploadProductVideo,
)

catalogRouter.delete(
  '/products/:id/videos/:videoId',
  requireVerifiedStudent,
  removeProductVideo,
)

// VIDEO REQUESTS
catalogRouter.post(
  '/products/:id/video-requests',
  requireVerifiedStudent,
  createRequest,
)

catalogRouter.get(
  '/video-requests',
  requireVerifiedStudent,
  listRequests,
)

catalogRouter.patch(
  '/video-requests/:requestId/decline',
  requireVerifiedStudent,
  declineRequest,
)

// FAVORITES
catalogRouter.get(
  '/favorites',
  requireVerifiedStudent,
  listFavorites,
)

catalogRouter.post(
  '/products/:id/favorite',
  requireVerifiedStudent,
  createFavorite,
)

catalogRouter.delete(
  '/products/:id/favorite',
  requireVerifiedStudent,
  deleteFavorite,
)