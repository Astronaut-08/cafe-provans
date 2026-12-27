import { createSlice } from '@reduxjs/toolkit'
import { locationSelected } from '../location/locationSlice'

const cartSlice = createSlice({
  name: 'cart',
  initialState: { items: [] }, // { id, name, price, quantity }
  reducers: {
    // dispatch(itemAdded(dish)), де dish це страва з меню
    itemAdded: (state, { payload: { id, name, price } }) => {
      const item = state.items.find((i) => i.id === id)
      if (item) item.quantity += 1
      else state.items.push({ id, name, price, quantity: 1 })
    },
    itemRemoved: (state, { payload: id }) => {
      const item = state.items.find((i) => i.id === id)
      if (!item) return
      item.quantity -= 1
      if (item.quantity === 0) state.items = state.items.filter((i) => i.id !== id)
    },
  },
  // Ціни й наявність страв у кожному закладі свої, тому при зміні міста кошик очищається
  extraReducers: (builder) => {
    builder.addCase(locationSelected, (state) => {
      state.items = []
    })
  },
})

export const { itemAdded, itemRemoved } = cartSlice.actions
export default cartSlice.reducer

export const selectCartCount = (state) =>
  state.cart.items.reduce((sum, i) => sum + i.quantity, 0)
export const selectCartTotal = (state) =>
  state.cart.items.reduce((sum, i) => sum + i.price * i.quantity, 0)