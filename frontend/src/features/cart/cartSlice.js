import { createSlice } from '@reduxjs/toolkit'
import { locationSelected } from '../location/locationSlice'

const MAX_QUANTITY = 50 // стільки ж приймає бекенд

// У кошику бувають страви ('dish') і набори ('promo'), їхні id можуть збігатися
export const cartKey = (type, id) => `${type}:${id}`

const cartSlice = createSlice({
  name: 'cart',
  initialState: { items: [] }, // { key, type, id, name, price, quantity }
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
  },
  // Ціни й наявність страв у кожному закладі свої, тому при зміні міста кошик очищається
  extraReducers: (builder) => {
    builder.addCase(locationSelected, (state) => {
      state.items = []
    })
  },
})

export const { itemAdded, itemRemoved, itemDeleted } = cartSlice.actions
export default cartSlice.reducer

export const selectCartCount = (state) =>
  state.cart.items.reduce((sum, i) => sum + i.quantity, 0)
export const selectCartTotal = (state) =>
  state.cart.items.reduce((sum, i) => sum + i.price * i.quantity, 0)
export const selectQuantity = (key) => (state) =>
  state.cart.items.find((i) => i.key === key)?.quantity ?? 0
