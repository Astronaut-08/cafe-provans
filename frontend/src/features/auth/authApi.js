import { baseApi } from '../../api/baseApi'
import { loggedOut, tokensReceived } from './authSlice'

async function saveTokens(_arg, { dispatch, queryFulfilled }) {
  try {
    const { data } = await queryFulfilled
    dispatch(tokensReceived(data))
  } catch {
    // помилку показує компонент
  }
}

export const authApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getMe: build.query({
      query: () => '/auth/me',
      providesTags: ['Me'],
    }),
    login: build.mutation({
      query: (body) => ({ url: '/auth/login', method: 'POST', body }),
      onQueryStarted: saveTokens,
    }),
    changePassword: build.mutation({
      query: (body) => ({ url: '/auth/change-password', method: 'POST', body }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled
          dispatch(tokensReceived(data))
          // Профіль оновлюємо одразу з відповіді, інакше RequireAuth ще бачить
          // старий must_change_password і повертає на форму зміни пароля
          dispatch(authApi.util.updateQueryData('getMe', undefined, () => data.user))
        } catch {
          // помилку показує компонент
        }
      },
    }),
    // Відновлення пароля (лише для адміністратора з email). Відповідь завжди однакова
    forgotPassword: build.mutation({
      query: (body) => ({ url: '/auth/forgot-password', method: 'POST', body }),
    }),
    resetPassword: build.mutation({
      query: (body) => ({ url: '/auth/reset-password', method: 'POST', body }),
    }),
    logout: build.mutation({
      query: (refreshToken) => ({
        url: '/auth/logout',
        method: 'POST',
        body: { refresh_token: refreshToken },
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        // Виходимо локально, навіть якщо сервер не відповів
        await queryFulfilled.catch(() => {})
        dispatch(loggedOut())
        dispatch(baseApi.util.resetApiState())
      },
    }),
  }),
})

export const {
  useGetMeQuery,
  useLoginMutation,
  useChangePasswordMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useLogoutMutation,
} = authApi
