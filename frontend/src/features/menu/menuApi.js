import { baseApi } from '../../api/baseApi'

export const menuApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getLocations: build.query({
      query: () => '/locations',
      providesTags: ['Location'],
    }),
    getMenu: build.query({
      query: (locationId) => `/locations/${locationId}/menu`,
      providesTags: (_result, _error, locationId) => [{ type: 'Menu', id: locationId }],
    }),
  }),
})

export const { useGetLocationsQuery, useGetMenuQuery } = menuApi
