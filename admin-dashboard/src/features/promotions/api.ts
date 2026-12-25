import { apiRequest } from '../../shared/http'

import type {
  CreatePromotionPackageInput,
  PromotionListResponse,
  PromotionPackage,
  PromotionPackageListResponse,
  PromotionReviewAction,
  StudentPromotion,
  UpdatePromotionPackageInput,
} from './types'

/**
 * Get submitted student promotion requests.
 * GET /admin/promotions
 */
export function getAdminPromotions(token: string) {
  return apiRequest<PromotionListResponse>(
    '/admin/promotions',
    {},
    token,
  )
}

/**
 * Approve or pause a student promotion.
 * PATCH /admin/promotions/:id
 */
export function updateAdminPromotion(
  token: string,
  promotionId: string,
  action: PromotionReviewAction,
) {
  return apiRequest<StudentPromotion>(
    `/admin/promotions/${encodeURIComponent(promotionId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ action }),
    },
    token,
  )
}

/**
 * Get configured promotion packages.
 * GET /admin/promotion-packages
 */
export function getAdminPromotionPackages(token: string) {
  return apiRequest<PromotionPackageListResponse>(
    '/admin/promotion-packages',
    {},
    token,
  )
}

/**
 * Create a promotion package.
 * POST /admin/promotion-packages
 */
export function createAdminPromotionPackage(
  token: string,
  input: CreatePromotionPackageInput,
) {
  return apiRequest<PromotionPackage>(
    '/admin/promotion-packages',
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
    token,
  )
}

/**
 * Update an existing promotion package.
 * PATCH /admin/promotion-packages/:id
 */
export function updateAdminPromotionPackage(
  token: string,
  packageId: string,
  input: UpdatePromotionPackageInput,
) {
  return apiRequest<PromotionPackage>(
    `/admin/promotion-packages/${encodeURIComponent(packageId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(input),
    },
    token,
  )
}