import { configureStore } from '@reduxjs/toolkit'
import { setupListeners } from '@reduxjs/toolkit/query'
import { baseApi } from '../api/baseApi'
import authReducer, { AUTH_KEY, readTokens, tokensSynced } from '../features/auth/authSlice'
import locationReducer, { LOCATION_KEY } from '../features/location/locationSlice'
import cartReducer from '../features/cart/cartSlice'

export const store = configureStore({
  reducer: {
    auth: authReducer,
    cart: cartReducer,
    location: locationReducer,
    [baseApi.reducerPath]: baseApi.reducer,
  },
  middleware: (getDefault) => getDefault().concat(baseApi.middleware),
})

setupListeners(store.dispatch)

// Зберігаємо в localStorage тільки те, що реально змінилося,
// інакше одна вкладка затре свіжі токени іншої.
let prev = store.getState()
store.subscribe(() => {
  const next = store.getState()
  if (next.auth !== prev.auth) {
    if (next.auth.refreshToken) localStorage.setItem(AUTH_KEY, JSON.stringify(next.auth))
    else localStorage.removeItem(AUTH_KEY)
  }
  if (next.location !== prev.location) {
    localStorage.setItem(LOCATION_KEY, String(next.location.selectedId))
  }
  prev = next
})

// Вхід, вихід або оновлення токенів в іншій вкладці
window.addEventListener('storage', (event) => {
  if (event.key !== AUTH_KEY) return
  const tokens = readTokens()
  store.dispatch(tokensSynced(tokens))
  if (!tokens.refreshToken) store.dispatch(baseApi.util.resetApiState())
})
