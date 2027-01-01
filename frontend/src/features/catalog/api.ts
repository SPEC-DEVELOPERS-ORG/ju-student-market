
import { apiRequest } from '../../shared/http'

import type {
  CreateProductInput,
  Favorite,
  Product,
  ProductFilters,
  ProductImage,
  ProductListResponse,
  ProductVideo,
  UpdateProductInput,
  VideoRequest,
  VideoType,
} from './types'

function buildProductQuery(filters: ProductFilters = {}) {
  const params = new URLSearchParams()

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== '') {
      params.set(key, String(value))
    }
  })

  const query = params.toString()
  return query ? `?${query}` : ''
}

// PRODUCTS

export function getProducts(filters: ProductFilters = {}) {
  return apiRequest<ProductListResponse>(
    `/products${buildProductQuery(filters)}`,
  )
}

export function createProduct(
  input: CreateProductInput,
  token: string,
) {
  return apiRequest<Product>(
    '/products',
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
    token,
  )
}

export function updateProduct(
  productId: string,
  input: UpdateProductInput,
  token: string,
) {
  return apiRequest<Product>(
    `/products/${productId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(input),
    },
    token,
  )
}

export function deleteProduct(
  productId: string,
  token: string,
) {
  return apiRequest<{ id: string; deleted: boolean }>(
    `/products/${productId}`,
    { method: 'DELETE' },
    token,
  )
}

// PRODUCT IMAGES

export function getProductImages(productId: string) {
  return apiRequest<ProductImage[]>(
    `/products/${productId}/images`,
  )
}

export function uploadProductImage(
  productId: string,
  file: File,
  token: string,
) {
  const formData = new FormData()
  formData.append('file', file)

  return apiRequest<ProductImage>(
    `/products/${productId}/images`,
    {
      method: 'POST',
      body: formData,
    },
    token,
  )
}

export function deleteProductImage(
  productId: string,
  imageId: string,
  token: string,
) {
  return apiRequest<{ id: string; deleted: boolean }>(
    `/products/${productId}/images/${imageId}`,
    { method: 'DELETE' },
    token,
  )
}

// PRODUCT VIDEOS

export function getProductVideos(productId: string) {
  return apiRequest<ProductVideo[]>(
    `/products/${productId}/videos`,
  )
}

export function uploadProductVideo(
  productId: string,
  file: File,
  type: VideoType,
  durationSeconds: number,
  token: string,
  requestId?: string,
) {
  const formData = new FormData()

  formData.append('file', file)
  formData.append('type', type)
  formData.append('durationSeconds', String(durationSeconds))

  if (requestId) {
    formData.append('requestId', requestId)
  }

  return apiRequest<ProductVideo>(
    `/products/${productId}/videos`,
    {
      method: 'POST',
      body: formData,
    },
    token,
  )
}

export function deleteProductVideo(
  productId: string,
  videoId: string,
  token: string,
) {
  return apiRequest<{ id: string; deleted: boolean }>(
    `/products/${productId}/videos/${videoId}`,
    { method: 'DELETE' },
    token,
  )
}

// VIDEO REQUESTS

export function createVideoRequest(
  productId: string,
  token: string,
  message?: string,
) {
  return apiRequest<VideoRequest>(
    `/products/${productId}/video-requests`,
    {
      method: 'POST',
      body: JSON.stringify({ message }),
    },
    token,
  )
}

export function getVideoRequests(token: string) {
  return apiRequest<VideoRequest[]>(
    '/video-requests',
    {},
    token,
  )
}

export function declineVideoRequest(
  requestId: string,
  token: string,
) {
  return apiRequest<VideoRequest>(
    `/video-requests/${requestId}/decline`,
    { method: 'PATCH' },
    token,
  )
}

// FAVORITES

export function getFavorites(token: string) {
  return apiRequest<Favorite[]>(
    '/favorites',
    {},
    token,
  )
}

export function addFavorite(
  productId: string,
  token: string,
) {
  return apiRequest<Favorite>(
    `/products/${productId}/favorite`,
    { method: 'POST' },
    token,
  )
}

export function removeFavorite(
  productId: string,
  token: string,
) {
  return apiRequest<{ productId: string; deleted: boolean }>(
    `/products/${productId}/favorite`,
    { method: 'DELETE' },
    token,
  )
}
