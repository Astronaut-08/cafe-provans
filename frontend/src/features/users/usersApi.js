import { baseApi } from '../../api/baseApi'

const invalidatesTags = ['User']

export const usersApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getUsers: build.query({ query: () => '/users', providesTags: ['User'] }),
    createUser: build.mutation({
      query: (body) => ({ url: '/users', method: 'POST', body }),
      invalidatesTags,
    }),
    updateUser: build.mutation({
      query: ({ id, ...body }) => ({ url: `/users/${id}`, method: 'PATCH', body }),
      invalidatesTags,
    }),
    resetUserPassword: build.mutation({
      query: (id) => ({ url: `/users/${id}/reset-password`, method: 'POST' }),
      invalidatesTags,
    }),
  }),
})

export const {
  useGetUsersQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useResetUserPasswordMutation,
} = usersApi

export const ROLES = {
  admin: { name: 'Адміністратор', rights: 'Керування закладами, меню, працівниками й замовленнями' },
  waiter: { name: 'Офіціант', rights: 'Замовлення та стоп-лист свого закладу' },
  chef: { name: 'Кухар', rights: 'Перегляд замовлень і статуси «У роботі» та «Готово»' },
}
