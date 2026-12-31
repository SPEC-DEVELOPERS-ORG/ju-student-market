import { getDb } from '../../shared/db.js'
import { ApiError } from '../../shared/http.js'

const db = getDb()

export async function createVideoRequest(
  productId: string,
  requesterId: string,
  message?: string,
) {
  const product = await db.product.findUnique({
    where: { id: productId },
    select: {
      id: true,
      sellerId: true,
      status: true,
    },
  })

  if (!product || product.status !== 'PUBLISHED') {
    throw new ApiError(404, 'PRODUCT_NOT_FOUND', 'Published product not found.')
  }

  if (product.sellerId === requesterId) {
    throw new ApiError(
      400,
      'OWN_PRODUCT',
      'You cannot request a video for your own product.',
    )
  }

  const existingRequest = await db.productVideoRequest.findFirst({
    where: {
      productId,
      requesterId,
      status: 'PENDING',
    },
  })

  if (existingRequest) {
    throw new ApiError(
      409,
      'REQUEST_ALREADY_EXISTS',
      'You already have a pending video request for this product.',
    )
  }

  return db.productVideoRequest.create({
    data: {
      productId,
      requesterId,
      message: message?.trim() || null,
    },
  })
}

export async function listSellerVideoRequests(sellerId: string) {
  return db.productVideoRequest.findMany({
    where: {
      product: {
        sellerId,
      },
    },
    include: {
      product: {
        select: {
          id: true,
          title: true,
        },
      },
      requester: {
        select: {
          id: true,
        },
      },
      video: true,
    },
    orderBy: {
      createdAt: 'desc',
    },
  })
}

export async function declineVideoRequest(
  requestId: string,
  sellerId: string,
) {
  const request = await db.productVideoRequest.findUnique({
    where: { id: requestId },
    include: {
      product: {
        select: {
          sellerId: true,
        },
      },
    },
  })

  if (!request) {
    throw new ApiError(404, 'REQUEST_NOT_FOUND', 'Video request not found.')
  }

  if (request.product.sellerId !== sellerId) {
    throw new ApiError(403, 'FORBIDDEN', 'You do not own this product.')
  }

  if (request.status !== 'PENDING') {
    throw new ApiError(
      400,
      'REQUEST_ALREADY_PROCESSED',
      'This request has already been processed.',
    )
  }

  return db.productVideoRequest.update({
    where: { id: requestId },
    data: {
      status: 'DECLINED',
    },
  })
}