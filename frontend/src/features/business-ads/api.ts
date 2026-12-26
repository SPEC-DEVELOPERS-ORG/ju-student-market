
import { apiRequest } from '../../shared/http'
import type {
  Advertisement,
  AdvertisementPackage,
  Business,
  CampaignMetrics,
  PublicAdvertisement,
} from './types'

export const businessAdsApi = {
  applications(token: string) {
    return apiRequest<Business[]>(
      '/business/applications',
      {},
      token,
    )
  },

  submitApplication(
    token: string,
    data: {
      name: string
      category: string
      description?: string
      location?: string
    },
  ) {
    return apiRequest<Business>(
      '/business/applications',
      {
        method: 'POST',
        body: JSON.stringify(data),
      },
      token,
    )
  },

  packages(token: string) {
    return apiRequest<AdvertisementPackage[]>(
      '/business/advertisement-packages',
      {},
      token,
    )
  },

  advertisements(token: string) {
    return apiRequest<Advertisement[]>(
      '/business/advertisements',
      {},
      token,
    )
  },

  createAdvertisement(
    token: string,
    data: {
      packageId: string
      title: string
      content: string
    },
  ) {
    return apiRequest<Advertisement>(
      '/business/advertisements',
      {
        method: 'POST',
        body: JSON.stringify(data),
      },
      token,
    )
  },

  updateAdvertisement(
    token: string,
    id: string,
    data: {
      title?: string
      content?: string
      packageId?: string
    },
  ) {
    return apiRequest<Advertisement>(
      `/business/advertisements/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(data),
      },
      token,
    )
  },

  metrics(token: string, id: string) {
    return apiRequest<CampaignMetrics>(
      `/business/advertisements/${encodeURIComponent(id)}/metrics`,
      {},
      token,
    )
  },

  publicAdvertisements() {
    return apiRequest<PublicAdvertisement[]>('/advertisements')
  },
}
