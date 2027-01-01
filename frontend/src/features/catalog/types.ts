
export type ProductCondition =
  | 'NEW'
  | 'LIKE_NEW'
  | 'GOOD'
  | 'FAIR'
  | 'POOR'

export type ProductStatus =
  | 'DRAFT'
  | 'PUBLISHED'
  | 'SOLD'

export type ProductSort =
  | 'newest'
  | 'oldest'
  | 'price_asc'
  | 'price_desc'

export type VideoType = 'PRIMARY' | 'ADDITIONAL'

export type VideoRequestStatus =
  | 'PENDING'
  | 'FULFILLED'
  | 'DECLINED'

export interface ProductCategory {
  id: string
  name: string
}

export interface ProductCampus {
  id: string
  name: string
}

export interface Product {
  id: string
  title: string
  description: string
  priceMinor: string
  currency: string
  condition: ProductCondition
  status?: ProductStatus
  createdAt: string
  updatedAt?: string
  category: ProductCategory
  campus: ProductCampus
}

export interface ProductFilters {
  q?: string
  campusId?: string
  categoryId?: string
  condition?: ProductCondition
  minPriceMinor?: string
  maxPriceMinor?: string
  sort?: ProductSort
  page?: number
  limit?: number
}

export interface ProductListResponse {
  items: Product[]
  page: number
  limit: number
  total: number
}

export interface CreateProductInput {
  categoryId: string
  campusId: string
  title: string
  description: string
  priceMinor: string
  condition: ProductCondition
}

export type UpdateProductInput =
  Partial<CreateProductInput>

export interface ProductImage {
  id: string
  productId: string
  storageKey: string
  mimeType: string
  sizeBytes: string
  sortOrder: number
  createdAt: string
  url: string
}

export interface ProductVideo {
  id: string
  productId: string
  uploaderId: string
  requestId: string | null
  type: VideoType
  storageKey: string
  mimeType: string
  sizeBytes: string
  durationSeconds: number
  createdAt: string
  url: string
}

export interface Favorite {
  userId: string
  productId: string
  createdAt: string
  product: Product & {
    images?: ProductImage[]
  }
}

export interface VideoRequest {
  id: string
  productId: string
  requesterId: string
  status: VideoRequestStatus
  message: string | null
  createdAt: string
  product?: {
    id: string
    title: string
  }
  requester?: {
    id: string
  }
  video?: ProductVideo | null
}
