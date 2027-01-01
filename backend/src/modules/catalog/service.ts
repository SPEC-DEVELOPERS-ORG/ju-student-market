
import { getDb } from '../../shared/db.js'
import { ApiError } from '../../shared/http.js'
import type {
  Prisma,
  ProductCondition,
} from '../../generated/prisma/client.js'

const db = getDb()

export type ProductSort =
  | 'newest'
  | 'oldest'
  | 'price_asc'
  | 'price_desc'

export interface ProductFilters {
  q?: string
  campusId?: string
  categoryId?: string
  condition?: ProductCondition
  minPriceMinor?: string
  maxPriceMinor?: string
  sort?: ProductSort
  page: number
  limit: number
}

export interface CreateProductInput {
  categoryId: string
  campusId: string
  title: string
  description: string
  priceMinor: string
  condition: ProductCondition
}

export interface UpdateProductInput {
  categoryId?: string
  campusId?: string
  title?: string
  description?: string
  priceMinor?: string
  condition?: ProductCondition
}

export async function getProducts(filters: ProductFilters) {
  const where: Prisma.ProductWhereInput = {
    status: 'PUBLISHED',
  }

  if (filters.campusId) where.campusId = filters.campusId
  if (filters.categoryId) where.categoryId = filters.categoryId
  if (filters.condition) where.condition = filters.condition

  if (filters.q) {
    where.OR = [
      {
        title: {
          contains: filters.q,
          mode: 'insensitive',
        },
      },
      {
        description: {
          contains: filters.q,
          mode: 'insensitive',
        },
      },
    ]
  }

  if (
    filters.minPriceMinor !== undefined ||
    filters.maxPriceMinor !== undefined
  ) {
    where.priceMinor = {
      ...(filters.minPriceMinor !== undefined
        ? { gte: BigInt(filters.minPriceMinor) }
        : {}),
      ...(filters.maxPriceMinor !== undefined
        ? { lte: BigInt(filters.maxPriceMinor) }
        : {}),
    }
  }

  const orderBy: Prisma.ProductOrderByWithRelationInput[] = []

  switch (filters.sort ?? 'newest') {
    case 'oldest':
      orderBy.push({ createdAt: 'asc' }, { id: 'asc' })
      break

    case 'price_asc':
      orderBy.push(
        { priceMinor: 'asc' },
        { createdAt: 'desc' },
        { id: 'desc' },
      )
      break

    case 'price_desc':
      orderBy.push(
        { priceMinor: 'desc' },
        { createdAt: 'desc' },
        { id: 'desc' },
      )
      break

    default:
      orderBy.push({ createdAt: 'desc' }, { id: 'desc' })
  }

  const skip = (filters.page - 1) * filters.limit

  const [products, total] = await Promise.all([
    db.product.findMany({
      where,
      orderBy,
      skip,
      take: filters.limit,
      select: {
        id: true,
        title: true,
        description: true,
        priceMinor: true,
        currency: true,
        condition: true,
        createdAt: true,
        category: {
          select: {
            id: true,
            name: true,
          },
        },
        campus: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    }),

    db.product.count({ where }),
  ])

  return {
    items: products.map((product) => ({
      ...product,
      priceMinor: product.priceMinor.toString(),
    })),
    page: filters.page,
    limit: filters.limit,
    total,
  }
}

export async function createProduct(
  sellerId: string,
  input: CreateProductInput,
) {
  const [category, campus] = await Promise.all([
    db.category.findFirst({
      where: {
        id: input.categoryId,
        active: true,
      },
      select: { id: true },
    }),

    db.campus.findFirst({
      where: {
        id: input.campusId,
        active: true,
      },
      select: { id: true },
    }),
  ])

  if (!category) {
    throw new ApiError(
      400,
      'INVALID_CATEGORY',
      'The selected category is unavailable.',
    )
  }

  if (!campus) {
    throw new ApiError(
      400,
      'INVALID_CAMPUS',
      'The selected campus is unavailable.',
    )
  }

  const product = await db.product.create({
    data: {
      sellerId,
      categoryId: input.categoryId,
      campusId: input.campusId,
      title: input.title,
      description: input.description,
      priceMinor: BigInt(input.priceMinor),
      condition: input.condition,
    },
    select: {
      id: true,
      title: true,
      description: true,
      priceMinor: true,
      currency: true,
      condition: true,
      status: true,
      createdAt: true,
      category: {
        select: {
          id: true,
          name: true,
        },
      },
      campus: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  })

  return {
    ...product,
    priceMinor: product.priceMinor.toString(),
  }
}

export async function updateProduct(
  productId: string,
  sellerId: string,
  input: UpdateProductInput,
) {
  const existing = await db.product.findUnique({
    where: { id: productId },
    select: {
      id: true,
      sellerId: true,
      status: true,
    },
  })

  if (!existing) {
    throw new ApiError(
      404,
      'PRODUCT_NOT_FOUND',
      'Product not found.',
    )
  }

  if (existing.sellerId !== sellerId) {
    throw new ApiError(
      403,
      'FORBIDDEN',
      'You cannot update this product.',
    )
  }

  if (existing.status === 'SOLD') {
    throw new ApiError(
      409,
      'PRODUCT_NOT_EDITABLE',
      'Sold products cannot be updated.',
    )
  }

  if (input.categoryId !== undefined) {
    const category = await db.category.findFirst({
      where: {
        id: input.categoryId,
        active: true,
      },
      select: { id: true },
    })

    if (!category) {
      throw new ApiError(
        400,
        'INVALID_CATEGORY',
        'The selected category is unavailable.',
      )
    }
  }

  if (input.campusId !== undefined) {
    const campus = await db.campus.findFirst({
      where: {
        id: input.campusId,
        active: true,
      },
      select: { id: true },
    })

    if (!campus) {
      throw new ApiError(
        400,
        'INVALID_CAMPUS',
        'The selected campus is unavailable.',
      )
    }
  }

  const product = await db.product.update({
    where: { id: productId },
    data: {
      ...(input.categoryId !== undefined && {
        categoryId: input.categoryId,
      }),
      ...(input.campusId !== undefined && {
        campusId: input.campusId,
      }),
      ...(input.title !== undefined && {
        title: input.title,
      }),
      ...(input.description !== undefined && {
        description: input.description,
      }),
      ...(input.priceMinor !== undefined && {
        priceMinor: BigInt(input.priceMinor),
      }),
      ...(input.condition !== undefined && {
        condition: input.condition,
      }),
    },
    select: {
      id: true,
      title: true,
      description: true,
      priceMinor: true,
      currency: true,
      condition: true,
      status: true,
      updatedAt: true,
    },
  })

  return {
    ...product,
    priceMinor: product.priceMinor.toString(),
  }
}

export async function deleteProduct(
  productId: string,
  sellerId: string,
) {
  const existing = await db.product.findUnique({
    where: { id: productId },
    select: {
      id: true,
      sellerId: true,
      status: true,
    },
  })

  if (!existing) {
    throw new ApiError(
      404,
      'PRODUCT_NOT_FOUND',
      'Product not found.',
    )
  }

  if (existing.sellerId !== sellerId) {
    throw new ApiError(
      403,
      'FORBIDDEN',
      'You cannot delete this product.',
    )
  }

  if (existing.status === 'SOLD') {
    throw new ApiError(
      409,
      'PRODUCT_NOT_DELETABLE',
      'Sold products cannot be deleted.',
    )
  }

  await db.product.delete({
    where: { id: productId },
  })

  return {
    id: productId,
    deleted: true,
  }
}
