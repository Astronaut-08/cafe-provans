import { baseApi } from '../../api/baseApi'

export const deliveryApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // Зони з містами та вулицями
    getDelivery: build.query({
      query: (locationId) => `/locations/${locationId}/delivery`,
    }),
    // mutation, бо це POST, який ми запускаємо по кнопці
    checkAddress: build.mutation({
      query: ({ locationId, city, street }) => ({
        url: `/locations/${locationId}/delivery/check-address`,
        method: 'POST',
        body: { city, street },
      }),
    }),
  }),
})

export const { useGetDeliveryQuery, useCheckAddressMutation } = deliveryApi
