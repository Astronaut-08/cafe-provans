import { baseApi } from '../../api/baseApi'

// Порожні фільтри не надсилаємо
const params = (filters) => Object.fromEntries(Object.entries(filters).filter(([, v]) => v))

export const ordersApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getOrders: build.query({
      query: ({ locationId, status, active, from, to, search }) => ({
        url: '/orders',
        params: params({
          location_id: locationId, status, active, search, created_from: from, created_to: to, limit: 200,
        }),
      }),
      providesTags: ['Order'],
    }),
    getOrder: build.query({
      query: (id) => `/orders/${id}`,
      providesTags: ['Order'],
    }),
    createOrder: build.mutation({
      query: (body) => ({ url: '/orders', method: 'POST', body }),
      invalidatesTags: ['Order'],
    }),
    // Замовлення гостя з сайту, без входу. Idempotency-Key захищає від дубля: повтор із тим самим ключем
    // і тим самим тілом не створює друге замовлення, а повертає перше (див. features/checkout/orderRequest.js)
    placeOrder: build.mutation({
      query: ({ locationId, idempotencyKey, body }) => ({
        url: `/locations/${locationId}/orders`,
        method: 'POST',
        body,
        headers: { 'Idempotency-Key': idempotencyKey },
      }),
    }),
    changeOrderStatus: build.mutation({
      query: ({ id, status, comment }) => ({ url: `/orders/${id}/status`, method: 'POST', body: { status, comment } }),
      invalidatesTags: ['Order'],
    }),
    confirmPayment: build.mutation({
      query: (id) => ({ url: `/orders/${id}/payment/confirm`, method: 'POST' }),
      invalidatesTags: ['Order'],
    }),
    updateOrderNotes: build.mutation({
      query: ({ id, staffNotes }) => ({ url: `/orders/${id}`, method: 'PATCH', body: { staff_notes: staffNotes } }),
      invalidatesTags: ['Order'],
    }),
  }),
})

export const {
  useGetOrdersQuery,
  useGetOrderQuery,
  useCreateOrderMutation,
  usePlaceOrderMutation,
  useChangeOrderStatusMutation,
  useConfirmPaymentMutation,
  useUpdateOrderNotesMutation,
} = ordersApi
