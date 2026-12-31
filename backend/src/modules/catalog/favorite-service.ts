import { getDb } from '../../shared/db.js'
import { ApiError } from '../../shared/http.js'

const db = getDb()

export async function addFavorite(
  userId: string,
  productId: string,
) {
  const product = await db.product.findUnique({
    where: { id: productId },
    select: {
      id: true,
      status: true,
    },
  })

  if (!product || product.status !== 'PUBLISHED') {
    throw new ApiError(
      404,
      'PRODUCT_NOT_FOUND',
      'Published product not found.',
    )
  }

  const existingFavorite = await db.favorite.findUnique({
    where: {
      userId_productId: {
        userId,
        productId,
      },
    },
  })

  if (existingFavorite) {
    throw new ApiError(
      409,
      'ALREADY_FAVORITED',
      'This product is already in your favorites.',
    )
  }

  return db.favorite.create({
    data: {
      userId,
      productId,
    },
    include: {
      product: {
        select: {
          id: true,
          title: true,
          priceMinor: true,
          currency: true,
          condition: true,
        },
      },
    },
  })
}

export async function getFavorites(userId: string) {
  const favorites = await db.favorite.findMany({
    where: {
      userId,
      product: {
        status: 'PUBLISHED',
      },
    },
    include: {
      product: {
        include: {
          images: {
            orderBy: {
              sortOrder: 'asc',
            },
          },
          category: true,
          campus: true,
        },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
  })

  return favorites.map((favorite) => ({
    ...favorite,
    product: {
      ...favorite.product,
      priceMinor: favorite.product.priceMinor.toString(),
      images: favorite.product.images.map((image) => ({
        ...image,
        sizeBytes: image.sizeBytes.toString(),
        url: `/uploads/${image.storageKey}`,
      })),
    },
  }))
}

export async function removeFavorite(
  userId: string,
  productId: string,
) {
  const favorite = await db.favorite.findUnique({
    where: {
      userId_productId: {
        userId,
        productId,
      },
    },
  })

  if (!favorite) {
    throw new ApiError(
      404,
      'FAVORITE_NOT_FOUND',
      'Favorite not found.',
    )
  }

  await db.favorite.delete({
    where: {
      userId_productId: {
        userId,
        productId,
      },
    },
  })

  return {
    productId,
    deleted: true,
  }
}