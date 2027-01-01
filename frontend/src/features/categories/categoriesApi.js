import { baseApi } from '../../api/baseApi'

// 'Dish' теж: кількість страв у категоріях вирішує, чи можна її видалити
const invalidatesTags = ['Category', 'Menu', 'Dish']

export const categoriesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    createCategory: build.mutation({
      query: (body) => ({ url: '/categories', method: 'POST', body }),
      invalidatesTags,
    }),
    updateCategory: build.mutation({
      query: ({ id, ...body }) => ({ url: `/categories/${id}`, method: 'PATCH', body }),
      invalidatesTags,
    }),
    deleteCategory: build.mutation({
      query: (id) => ({ url: `/categories/${id}`, method: 'DELETE' }),
      invalidatesTags,
    }),
    // Окремого ендпоінта для порядку немає, тому змінюємо sort_order по одній
    reorderCategories: build.mutation({
      async queryFn(changes, _api, _extra, baseQuery) {
        for (const { id, sort_order } of changes) {
          const result = await baseQuery({ url: `/categories/${id}`, method: 'PATCH', body: { sort_order } })
          if (result.error) return { error: result.error }
        }
        return { data: null }
      },
      invalidatesTags,
    }),
  }),
})

export const {
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
  useDeleteCategoryMutation,
  useReorderCategoriesMutation,
} = categoriesApi
