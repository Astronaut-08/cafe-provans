import { createSlice } from '@reduxjs/toolkit'

export const LOCATION_KEY = 'provans.location'

const locationSlice = createSlice({
  name: 'location',
  initialState: () => ({ selectedId: Number(localStorage.getItem(LOCATION_KEY)) || null }),
  reducers: {
    locationSelected: (state, { payload }) => {
      state.selectedId = payload
    },
  },
})

export const { locationSelected } = locationSlice.actions
export default locationSlice.reducer
