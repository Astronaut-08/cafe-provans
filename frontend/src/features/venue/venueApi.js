import { baseApi } from '../../api/baseApi'

const invalidatesTags = ['Location']

// Керування закладами (лише адмін). Список усіх закладів: useGetAdminLocationsQuery у dishesApi
export const venueApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    createLocation: build.mutation({
      query: (body) => ({ url: '/admin/locations', method: 'POST', body }),
      invalidatesTags,
    }),
    updateLocation: build.mutation({
      query: ({ id, ...body }) => ({ url: `/admin/locations/${id}`, method: 'PATCH', body }),
      invalidatesTags,
    }),
    uploadLocationImage: build.mutation({
      query: ({ id, file }) => {
        const body = new FormData()
        body.append('file', file)
        return { url: `/admin/locations/${id}/image`, method: 'POST', body }
      },
      invalidatesTags,
    }),
  }),
})

export const { useCreateLocationMutation, useUpdateLocationMutation, useUploadLocationImageMutation } = venueApi
