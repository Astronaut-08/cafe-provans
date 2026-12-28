import { Link } from 'react-router-dom'
import { useSelectedLocation } from '../../../features/location/useSelectedLocation'
import { formatHours, parseInstagram, telHref } from '../../../utils/format'
import ContactLinks from '../../Support/ContactLinks/ContactLinks'
import styles from './SiteFooter.module.css'

export default function SiteFooter() {
  const { location } = useSelectedLocation()
  const hours = formatHours(location)
  const instagram = parseInstagram(location?.instagram)

  return (
    <footer className={styles.footer}>
      <div className="container">
        <div className={styles.columns}>
          <div>
            <p className={styles.logo}>Provans</p>
            <p className={styles.muted}>Піца на дровах. Теплі зустрічі.</p>
          </div>
          <div>
            <p>{location?.city}</p>
            {hours && <p className={styles.hours}>Пн–Нд · {hours}</p>}
          </div>
          <div>
            {location?.phone && <p><a href={telHref(location.phone)}>{location.phone}</a></p>}
            {instagram && (
              <p className={styles.instagram}>
                <a href={instagram.url} target="_blank" rel="noreferrer">
                  Instagram · {instagram.handle} ↗
                </a>
              </p>
            )}
          </div>
          <Link to="/menu" className={styles.menuLink}>Меню та замовлення ↗</Link>
        </div>

        <ContactLinks className={styles.mobileContacts} />

        <div className={styles.bottom}>
          <p>© Provans{location?.city && ` · ${location.city}`}</p>
          <p>Меню, ціни та пропозиції ілюстративні.</p>
        </div>
      </div>
    </footer>
  )
}
