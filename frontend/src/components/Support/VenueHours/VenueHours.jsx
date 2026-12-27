import { useSelectedLocation } from '../../../features/location/useSelectedLocation'

const hhmm = (time) => time.slice(0, 5) // "10:00:00" -> "10:00"

export default function VenueHours() {
  const { location, isLoading, isError } = useSelectedLocation()

  if (isLoading) return <p>Завантаження…</p>
  if (isError || !location) return <p>Не вдалося завантажити години роботи.</p>

  const { city, name, opening_time, closing_time, is_open_now } = location

  return (
    <div>
      <h3>{city ?? name}</h3>
      {opening_time && closing_time && <p>{hhmm(opening_time)}–{hhmm(closing_time)}</p>}
      {is_open_now !== null && <p>{is_open_now ? 'Зараз відчинено' : 'Зараз зачинено'}</p>}
    </div>
  )
}