import { baseApi } from '../../api/baseApi'

const invalidatesTags = ['Dish', 'Menu']

export const dishesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // Страви, довідники та вимкнені заклади бачить лише адмін
    getDishes: build.query({
      query: () => ({ url: '/dishes', params: { limit: 500 } }),
      providesTags: ['Dish'],
    }),
    getCategories: build.query({ query: () => '/categories', providesTags: ['Category'] }),
    getAllergens: build.query({ query: () => '/allergens' }),
    getAdminLocations: build.query({
      query: () => '/admin/locations',
      providesTags: ['Location'],
    }),
    createDish: build.mutation({
      query: (body) => ({ url: '/dishes', method: 'POST', body }),
      invalidatesTags,
    }),
    updateDish: build.mutation({
      query: ({ id, ...body }) => ({ url: `/dishes/${id}`, method: 'PATCH', body }),
      invalidatesTags,
    }),
    setDishLocation: build.mutation({
      query: ({ id, locationId, ...body }) => ({ url: `/dishes/${id}/locations/${locationId}`, method: 'PUT', body }),
      invalidatesTags,
    }),
    uploadDishImage: build.mutation({
      query: ({ id, file }) => {
        const body = new FormData()
        body.append('file', file)
        return { url: `/dishes/${id}/image`, method: 'POST', body }
      },
      invalidatesTags,
    }),
    // Стоп-лист: доступний офіціанту у своєму закладі
    setAvailability: build.mutation({
      query: ({ locationId, dishId, isAvailable }) => ({
        url: `/locations/${locationId}/menu/${dishId}/availability`,
        method: 'PATCH',
        body: { is_available: isAvailable },
      }),
      invalidatesTags,
    }),
  }),
})

export const {
  useGetDishesQuery,
  useGetCategoriesQuery,
  useGetAllergensQuery,
  useGetAdminLocationsQuery,
  useCreateDishMutation,
  useUpdateDishMutation,
  useSetDishLocationMutation,
  useUploadDishImageMutation,
  useSetAvailabilityMutation,
} = dishesApi
