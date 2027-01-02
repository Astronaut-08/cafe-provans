import { createSlice } from '@reduxjs/toolkit'
import { locationSelected, readSelectedLocationId } from '../location/locationSlice'
import { cartKey, MAX_QUANTITY, readCart } from './cartStorage'

export { cartKey }

const cartSlice = createSlice({
  name: 'cart',
  // { key, type, id, name, price, quantity }. Кошик, збережений у localStorage, повертається після оновлення сторінки
  // pricesChanged: чинне меню змінило ціни в кошику (гість має про це знати). У localStorage не зберігається.
  initialState: () => ({ items: readCart(readSelectedLocationId()), pricesChanged: false }),
  reducers: {
    itemAdded: (state, { payload: { type = 'dish', id, name, price } }) => {
      const key = cartKey(type, id)
      const item = state.items.find((i) => i.key === key)
      if (!item) state.items.push({ key, type, id, name, price, quantity: 1 })
      else if (item.quantity < MAX_QUANTITY) item.quantity += 1
    },
    itemRemoved: (state, { payload: key }) => {
      const item = state.items.find((i) => i.key === key)
      if (!item) return
      item.quantity -= 1
      if (item.quantity === 0) state.items = state.items.filter((i) => i.key !== key)
    },
    // Прибрати весь рядок (кнопка × у кошику)
    itemDeleted: (state, { payload: key }) => {
      state.items = state.items.filter((i) => i.key !== key)
    },
    // Прибрати кілька рядків одразу (позиції, яких уже немає в меню)
    itemsDeleted: (state, { payload: keys }) => {
      state.items = state.items.filter((i) => !keys.includes(i.key))
    },
    // Замовлення прийнято: кошик порожній
    cartCleared: (state) => {
      state.items = []
      state.pricesChanged = false
    },
    // Свіжі ціни з меню: { 'dish:5': 120 }. Зберігається те, що гість ще не оплатив, тож ціна мала б бути актуальною
    pricesRefreshed: (state, { payload: prices }) => {
      for (const item of state.items) {
        if (item.key in prices) item.price = prices[item.key]
      }
      state.pricesChanged = true
    },
    // Кошик змінила інша вкладка
    cartSynced: (state, { payload: items }) => {
      state.items = items
    },
  },
  // Ціни й наявність страв у кожному закладі свої, тому при зміні міста кошик очищається
  extraReducers: (builder) => {
    builder.addCase(locationSelected, (state) => {
      state.items = []
      state.pricesChanged = false
    })
  },
})

export const { itemAdded, itemRemoved, itemDeleted, itemsDeleted, cartCleared, pricesRefreshed, cartSynced } =
  cartSlice.actions
export default cartSlice.reducer

export const selectCartCount = (state) =>
  state.cart.items.reduce((sum, i) => sum + i.quantity, 0)
export const selectCartTotal = (state) =>
  state.cart.items.reduce((sum, i) => sum + i.price * i.quantity, 0)
export const selectQuantity = (key) => (state) =>
  state.cart.items.find((i) => i.key === key)?.quantity ?? 0
