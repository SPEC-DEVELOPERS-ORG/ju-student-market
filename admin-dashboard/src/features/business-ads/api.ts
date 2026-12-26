
import { apiRequest } from '../../shared/http'
import type {
  Advertisement,
  AdvertisementPackage,
  Business,
} from './types'

export const adminBusinessAdsApi = {
  businesses(token: string, status?: string) {
    const query = status ? `?status=${encodeURIComponent(status)}` : ''

    return apiRequest<Business[]>(
      `/admin/businesses${query}`,
      {},
      token,
    )
  },

  reviewBusiness(
    token: string,
    id: string,
    data: { decision: 'APPROVE' | 'REJECT'; reason?: string },
  ) {
    return apiRequest<Business>(
      `/admin/businesses/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(data),
      },
      token,
    )
  },

  packages(token: string) {
    return apiRequest<AdvertisementPackage[]>(
      '/admin/advertisement-packages',
      {},
      token,
    )
  },

  createPackage(
    token: string,
    data: {
      name: string
      durationDays: number
      priceMinor: string
      currency: string
      placementRules: Record<string, unknown>
    },
  ) {
    return apiRequest<AdvertisementPackage>(
      '/admin/advertisement-packages',
      {
        method: 'POST',
        body: JSON.stringify(data),
      },
      token,
    )
  },

  updatePackage(
    token: string,
    id: string,
    data: Partial<{
      name: string
      durationDays: number
      priceMinor: string
      currency: string
      placementRules: Record<string, unknown>
      active: boolean
    }>,
  ) {
    return apiRequest<AdvertisementPackage>(
      `/admin/advertisement-packages/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(data),
      },
      token,
    )
  },

  advertisements(token: string, status?: string) {
    const query = status ? `?status=${encodeURIComponent(status)}` : ''

    return apiRequest<Advertisement[]>(
      `/admin/advertisements${query}`,
      {},
      token,
    )
  },

  moderateAdvertisement(
    token: string,
    id: string,
    data: {
      action: 'APPROVE' | 'REJECT' | 'PAUSE'
      reason?: string
    },
  ) {
    return apiRequest<{
      id: string
      title: string
      status: string
    }>(
      `/admin/advertisements/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(data),
      },
      token,
    )
  },
}
