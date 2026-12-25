import { apiRequest } from '../../shared/http'

import type {
  CreatePromotionInput,
  ListResult,
  PromotionPackage,
  StudentPromotion,
} from './types'

export function getPromotionPackages(
  token?: string,
  signal?: AbortSignal,
) {
  return apiRequest<ListResult<PromotionPackage>>(
    '/promotion-packages',
    {
      method: 'GET',
      signal,
    },
    token,
  )
}

export function getMyPromotions(
  token: string,
  signal?: AbortSignal,
) {
  return apiRequest<ListResult<StudentPromotion>>(
    '/me/promotions',
    {
      method: 'GET',
      signal,
    },
    token,
  )
}

export function requestPromotion(
  token: string,
  productId: string,
  input: CreatePromotionInput,
) {
  return apiRequest<StudentPromotion>(
    `/products/${encodeURIComponent(productId)}/promotions`,
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
    token,
  )
}

export function getItems<T>(result: ListResult<T>): T[] {
  return Array.isArray(result)
    ? result
    : result.items
}