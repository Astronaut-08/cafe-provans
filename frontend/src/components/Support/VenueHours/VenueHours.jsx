import { useSelectedLocation } from '../../../features/location/useSelectedLocation'
import { formatHours } from '../../../utils/format'
import styles from './VenueHours.module.css'

// Рядок "Кафе · місто / години" на телефоні (на десктопі це є в шапці)
export default function VenueHours() {
  const { location } = useSelectedLocation()
  const hours = formatHours(location)

  return (
    <div className={styles.row}>
      <p className={styles.city}>Кафе{location?.city && ` · ${location.city}`}</p>
      {hours && <p>{hours} щодня</p>}
    </div>
  )
}
