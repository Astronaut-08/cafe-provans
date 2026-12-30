import { baseApi } from '../../api/baseApi'

// Акції очима адміна: з чернетками й паузами. 'Menu' скидаємо, щоб гостьовий список теж оновився
const invalidatesTags = ['Offer', 'Menu']

export const offersApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getAdminPromotions: build.query({ query: () => '/admin/promotions', providesTags: ['Offer'] }),
    createPromotion: build.mutation({
      query: (body) => ({ url: '/admin/promotions', method: 'POST', body }),
      invalidatesTags,
    }),
    updatePromotion: build.mutation({
      query: ({ id, ...body }) => ({ url: `/admin/promotions/${id}`, method: 'PATCH', body }),
      invalidatesTags,
    }),
  }),
})

export const { useGetAdminPromotionsQuery, useCreatePromotionMutation, useUpdatePromotionMutation } = offersApi
