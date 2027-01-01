import { unlink } from 'node:fs/promises'
import path from 'node:path'
import type { VideoType } from '../../generated/prisma/enums.js'
import { getDb } from '../../shared/db.js'
import { ApiError } from '../../shared/http.js'

const db = getDb()

async function removePhysicalFile(storageKey: string) {
  const uploadsDirectory = path.resolve(process.cwd(), 'uploads')
  const filePath = path.resolve(uploadsDirectory, storageKey)

  if (!filePath.startsWith(uploadsDirectory + path.sep)) {
    throw new ApiError(400, 'INVALID_STORAGE_KEY', 'Invalid storage key.')
  }

  await unlink(filePath).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== 'ENOENT') throw error
  })
}

export async function addProductVideo(
  productId: string,
  uploaderId: string,
  file: Express.Multer.File,
  type: VideoType,
  durationSeconds: number,
  requestId?: string,
) {
  try {
    const product = await db.product.findUnique({
      where: { id: productId },
      select: {
        sellerId: true,
        status: true,
      },
    })

    if (!product) {
      throw new ApiError(404, 'PRODUCT_NOT_FOUND', 'Product not found.')
    }

    if (product.sellerId !== uploaderId) {
      throw new ApiError(403, 'FORBIDDEN', 'You do not own this product.')
    }

    if (product.status === 'SOLD') {
      throw new ApiError(400, 'PRODUCT_SOLD', 'Cannot modify a sold product.')
    }

    if (requestId) {
      const request = await db.productVideoRequest.findUnique({
        where: { id: requestId },
      })

      if (!request || request.productId !== productId) {
        throw new ApiError(
          404,
          'REQUEST_NOT_FOUND',
          'Video request not found for this product.',
        )
      }

      if (request.status !== 'PENDING') {
        throw new ApiError(
          400,
          'REQUEST_ALREADY_PROCESSED',
          'This video request has already been processed.',
        )
      }
    }

    const storageKey = `products/${file.filename}`

    const video = await db.$transaction(async (tx) => {
      const createdVideo = await tx.productVideo.create({
        data: {
          productId,
          uploaderId,
          type,
          storageKey,
          mimeType: file.mimetype,
          sizeBytes: BigInt(file.size),
          durationSeconds,
          ...(requestId ? { requestId } : {}),
        },
      })

      if (requestId) {
        const updatedRequest = await tx.productVideoRequest.updateMany({
          where: {
            id: requestId,
            productId,
            status: 'PENDING',
          },
          data: {
            status: 'FULFILLED',
          },
        })

        if (updatedRequest.count !== 1) {
          throw new ApiError(
            409,
            'REQUEST_ALREADY_PROCESSED',
            'This video request has already been processed.',
          )
        }
      }

      return createdVideo
    })

    return {
      ...video,
      sizeBytes: video.sizeBytes.toString(),
      url: `/uploads/${storageKey}`,
    }
  } catch (error) {
    await unlink(file.path).catch(() => undefined)
    throw error
  }
}

export async function listProductVideos(productId: string) {
  const product = await db.product.findUnique({
    where: { id: productId },
    select: { status: true },
  })

  if (!product || product.status !== 'PUBLISHED') {
    throw new ApiError(
      404,
      'PRODUCT_NOT_FOUND',
      'Published product not found.',
    )
  }

  const videos = await db.productVideo.findMany({
    where: { productId },
    orderBy: { createdAt: 'desc' },
  })

  return videos.map((video) => ({
    ...video,
    sizeBytes: video.sizeBytes.toString(),
    url: `/uploads/${video.storageKey}`,
  }))
}

export async function deleteProductVideo(
  productId: string,
  videoId: string,
  uploaderId: string,
) {
  const video = await db.productVideo.findUnique({
    where: { id: videoId },
    include: {
      product: {
        select: { sellerId: true },
      },
    },
  })

  if (!video || video.productId !== productId) {
    throw new ApiError(404, 'VIDEO_NOT_FOUND', 'Product video not found.')
  }

  if (video.product.sellerId !== uploaderId) {
    throw new ApiError(403, 'FORBIDDEN', 'You do not own this product.')
  }

  await db.productVideo.delete({
    where: { id: videoId },
  })

  await removePhysicalFile(video.storageKey)

  return { id: videoId, deleted: true }
}