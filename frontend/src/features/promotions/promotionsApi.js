import { baseApi } from '../../api/baseApi'

export const promotionsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getPromotions: build.query({
      query: (locationId) => `/locations/${locationId}/promotions`,
      providesTags: (_result, _error, locationId) => [{ type: 'Menu', id: locationId }],
    }),
  }),
})

export const { useGetPromotionsQuery } = promotionsApi
