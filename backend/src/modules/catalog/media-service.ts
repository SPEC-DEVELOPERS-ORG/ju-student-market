
import { unlink } from 'node:fs/promises'
import path from 'node:path'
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

export async function addProductImage(
  productId: string,
  sellerId: string,
  file: Express.Multer.File,
) {
  try {
    const product = await db.product.findUnique({
      where: { id: productId },
      select: { sellerId: true, status: true },
    })

    if (!product) {
      throw new ApiError(404, 'PRODUCT_NOT_FOUND', 'Product not found.')
    }

    if (product.sellerId !== sellerId) {
      throw new ApiError(403, 'FORBIDDEN', 'You do not own this product.')
    }

    if (product.status === 'SOLD') {
      throw new ApiError(400, 'PRODUCT_SOLD', 'Cannot modify a sold product.')
    }

    const storageKey = `products/${file.filename}`

    const image = await db.productImage.create({
      data: {
        productId,
        storageKey,
        mimeType: file.mimetype,
        sizeBytes: BigInt(file.size),
      },
    })

    return {
      ...image,
      sizeBytes: image.sizeBytes.toString(),
      url: `/uploads/${storageKey}`,
    }
  } catch (error) {
    await unlink(file.path).catch(() => undefined)
    throw error
  }
}

export async function listProductImages(productId: string) {
  const product = await db.product.findUnique({
    where: { id: productId },
    select: { status: true },
  })

  if (!product || product.status !== 'PUBLISHED') {
    throw new ApiError(404, 'PRODUCT_NOT_FOUND', 'Published product not found.')
  }

  const images = await db.productImage.findMany({
    where: { productId },
    orderBy: { sortOrder: 'asc' },
  })

  return images.map((image) => ({
    ...image,
    sizeBytes: image.sizeBytes.toString(),
    url: `/uploads/${image.storageKey}`,
  }))
}

export async function deleteProductImage(
  productId: string,
  imageId: string,
  sellerId: string,
) {
  const image = await db.productImage.findUnique({
    where: { id: imageId },
    include: {
      product: {
        select: { sellerId: true, id: true },
      },
    },
  })

  if (!image || image.productId !== productId) {
    throw new ApiError(404, 'IMAGE_NOT_FOUND', 'Product image not found.')
  }

  if (image.product.sellerId !== sellerId) {
    throw new ApiError(403, 'FORBIDDEN', 'You do not own this product.')
  }

  await db.productImage.delete({
    where: { id: imageId },
  })

  await removePhysicalFile(image.storageKey)

  return { id: imageId, deleted: true }
}
