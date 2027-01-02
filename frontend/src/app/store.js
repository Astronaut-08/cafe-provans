import { configureStore } from '@reduxjs/toolkit'
import { setupListeners } from '@reduxjs/toolkit/query'
import { baseApi } from '../api/baseApi'
import authReducer, { AUTH_KEY, readTokens, tokensSynced } from '../features/auth/authSlice'
import locationReducer, { LOCATION_KEY } from '../features/location/locationSlice'
import cartReducer, { cartSynced } from '../features/cart/cartSlice'
import { CART_KEY, readCart, writeCart } from '../features/cart/cartStorage'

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

// Кошик, який щойно прийшов з іншої вкладки, назад не записуємо (інакше вкладки вічно перезаписували б одна одну)
let isSyncing = false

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
  // Кошик пишемо й тоді, коли змінився заклад: він зберігається разом із кошиком
  if (next.cart !== prev.cart || next.location.selectedId !== prev.location.selectedId) {
    if (!isSyncing) writeCart(next.location.selectedId, next.cart.items)
  }
  prev = next
})

// Кошик в іншій вкладці: замовили там, то й тут кошик має спорожніти, інакше можна замовити вдруге
window.addEventListener('storage', (event) => {
  if (event.key !== CART_KEY && event.key !== null) return // null: сховище очищено повністю
  isSyncing = true
  try {
    store.dispatch(cartSynced(readCart(store.getState().location.selectedId)))
  } finally {
    isSyncing = false
  }
})

// Вхід, вихід або оновлення токенів в іншій вкладці
window.addEventListener('storage', (event) => {
  if (event.key !== AUTH_KEY) return
  const tokens = readTokens()
  store.dispatch(tokensSynced(tokens))
  if (!tokens.refreshToken) store.dispatch(baseApi.util.resetApiState())
})
