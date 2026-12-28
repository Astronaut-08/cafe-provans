import { useDispatch } from 'react-redux'
import { locationSelected } from '../../../features/location/locationSlice'
import { useSelectedLocation } from '../../../features/location/useSelectedLocation'
import styles from './CitySelect.module.css'

export default function CitySelect({ wide = false }) {
  const dispatch = useDispatch()
  const { location, locations } = useSelectedLocation()

  return (
    <div className={`${styles.select} ${wide ? styles.wide : ''}`}>
      <select
        aria-label="Місто"
        value={location?.id ?? ''}
        onChange={(e) => dispatch(locationSelected(Number(e.target.value)))}
      >
        {locations.map((l) => (
          <option key={l.id} value={l.id}>{l.city ?? l.name}</option>
        ))}
      </select>
    </div>
  )
}
