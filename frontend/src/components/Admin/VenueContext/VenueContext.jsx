import { formatHours } from '../../../utils/format'
import styles from './VenueContext.module.css'

// Який заклад зараз на екрані. Працівник прив'язаний до свого, адмін може обрати будь-який або всі
export default function VenueContext({ locations, venueId, canChoose, onChange }) {
  const venue = locations.find((l) => l.id === venueId)
  const hours = formatHours(venue)

  return (
    <div className={styles.venue}>
      {canChoose ? (
        <select aria-label="Заклад" value={venueId ?? ''} onChange={(e) => onChange(Number(e.target.value) || null)}>
          <option value="">Усі заклади</option>
          {locations.map((l) => <option key={l.id} value={l.id}>Кафе · {l.city ?? l.name}</option>)}
        </select>
      ) : (
        <p className={styles.title}>Кафе{venue?.city && ` · ${venue.city}`}</p>
      )}
      {hours && <p className={styles.hours}>Щодня {hours}</p>}
    </div>
  )
}
