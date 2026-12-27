import { createSlice } from '@reduxjs/toolkit'

export const AUTH_KEY = 'provans.auth'
const empty = { accessToken: null, refreshToken: null }

export function readTokens() {
  try {
    return JSON.parse(localStorage.getItem(AUTH_KEY)) ?? empty
  } catch {
    return empty
  }
}

const authSlice = createSlice({
  name: 'auth',
  initialState: readTokens,
  reducers: {
    // payload: відповідь /auth/login, /auth/refresh або /auth/change-password
    tokensReceived: (_state, { payload }) => ({
      accessToken: payload.access_token,
      refreshToken: payload.refresh_token,
    }),
    tokensSynced: (_state, { payload }) => payload,
    loggedOut: () => empty,
  },
})

export const { tokensReceived, tokensSynced, loggedOut } = authSlice.actions
export default authSlice.reducer
