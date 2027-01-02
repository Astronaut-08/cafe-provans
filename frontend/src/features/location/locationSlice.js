import { createSlice } from '@reduxjs/toolkit'

export const LOCATION_KEY = 'provans.location'

// Обраний раніше заклад (null, якщо не обирали або сховище недоступне)
export function readSelectedLocationId() {
  try {
    return Number(localStorage.getItem(LOCATION_KEY)) || null
  } catch {
    return null
  }
}

const locationSlice = createSlice({
  name: 'location',
  initialState: () => ({ selectedId: readSelectedLocationId() }),
  reducers: {
    locationSelected: (state, { payload }) => {
      state.selectedId = payload
    },
  },
})

export const { locationSelected } = locationSlice.actions
export default locationSlice.reducer
