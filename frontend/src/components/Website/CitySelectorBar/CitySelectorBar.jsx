import { useDispatch } from 'react-redux'
import { locationSelected } from '../../../features/location/locationSlice'
import { useSelectedLocation } from '../../../features/location/useSelectedLocation'

export default function CitySelectorBar() {
  const dispatch = useDispatch()
  const { location, locations } = useSelectedLocation()

  return (
    <select
      value={location?.id ?? ''}
      onChange={(e) => dispatch(locationSelected(Number(e.target.value)))}
    >
      {locations.map((l) => (
        <option key={l.id} value={l.id}>{l.city ?? l.name}</option>
      ))}
    </select>
  )
}