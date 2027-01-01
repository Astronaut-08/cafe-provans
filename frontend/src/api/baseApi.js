import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import { loggedOut, readTokens, tokensReceived, tokensSynced } from '../features/auth/authSlice'

// Відносна адреса: у розробці її проксіює Vite, на сервері nginx
const BASE_URL = '/api/v1'

const rawBaseQuery = fetchBaseQuery({
  baseUrl: BASE_URL,
  prepareHeaders: (headers, { getState }) => {
    const token = getState().auth.accessToken
    if (token) headers.set('Authorization', `Bearer ${token}`)
    return headers
  },
})

// Бекенд вважає два refresh з одним токеном крадіжкою і відкликає всі токени,
// тому оновлення має йти строго в одному місці.
let refreshing = null

function refreshOnce(api, extra, usedToken) {
  refreshing ??= withTabLock(async () => {
    const { accessToken, refreshToken } = api.getState().auth
    // Поки чекали на чергу, токени вже могли оновитися
    if (!refreshToken || accessToken !== usedToken) return

    // Інша вкладка могла вже оновити токени
    const stored = readTokens()
    if (stored.accessToken !== usedToken) {
      api.dispatch(tokensSynced(stored))
      return
    }

    const result = await rawBaseQuery(
      { url: '/auth/refresh', method: 'POST', body: { refresh_token: refreshToken } },
      api,
      extra,
    )
    if (result.data) {
      api.dispatch(tokensReceived(result.data))
    } else if (result.error.status === 401) {
      api.dispatch(loggedOut())
      api.dispatch(baseApi.util.resetApiState())
    }
  }).finally(() => {
    refreshing = null
  })
  return refreshing
}

// Web Locks є лише на HTTPS та localhost
function withTabLock(task) {
  return navigator.locks ? navigator.locks.request('provans.refresh', task) : task()
}

async function baseQueryWithReauth(args, api, extra) {
  if (refreshing) await refreshing
  const usedToken = api.getState().auth.accessToken
  let result = await rawBaseQuery(args, api, extra)

  const code = result.error?.data?.error?.code
  const expired = result.error?.status === 401 && (code === 'token_expired' || code === 'invalid_token')
  if (expired) {
    await refreshOnce(api, extra, usedToken)
    const token = api.getState().auth.accessToken
    if (token && token !== usedToken) result = await rawBaseQuery(args, api, extra)
  }
  return result
}

// Один api на весь застосунок. Ендпоінти додають модулі через injectEndpoints
export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['Me', 'Location', 'Menu', 'Order', 'User', 'Dish', 'Category', 'Offer', 'AiSettings'],
  endpoints: () => ({}),
})
