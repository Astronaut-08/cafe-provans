import { useSelectedLocation } from '../../../features/location/useSelectedLocation'
import { parseInstagram, telHref } from '../../../utils/format'
import styles from './ContactLinks.module.css'

export default function ContactLinks({ className = '' }) {
  const { location } = useSelectedLocation()
  const instagram = parseInstagram(location?.instagram)

  return (
    <div className={`${styles.links} ${className}`}>
      {location?.phone && <a href={telHref(location.phone)}>{location.phone}</a>}
      {instagram && (
        <a href={instagram.url} target="_blank" rel="noreferrer">{instagram.handle} ↗</a>
      )}
    </div>
  )
}
