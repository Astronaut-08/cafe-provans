import { Link, useLocation, useMatches } from 'react-router-dom'
import { useSelectedLocation } from '../../../features/location/useSelectedLocation'
import { useDishes } from '../../../features/menu/useDishes'
import { formatHours, parseInstagram, telHref } from '../../../utils/format'
import ContactLinks from '../../Support/ContactLinks/ContactLinks'
import styles from './SiteFooter.module.css'

export default function SiteFooter() {
  const { location } = useSelectedLocation()
  const hours = formatHours(location)
  const instagram = parseInstagram(location?.instagram)

  // На 404 і коли меню порожнє: посилання веде на головну, а примітки про ціни немає
  const { pathname } = useLocation()
  const matches = useMatches()
  const { dishes, isLoading } = useDishes()
  const isMinimal =
    matches.some((m) => m.handle?.notFound) || (pathname === '/menu' && !isLoading && dishes.length === 0)

  return (
    <footer className={`${styles.footer} ${isMinimal ? styles.minimal : ''}`}>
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
          <Link to={isMinimal ? '/' : '/menu'} className={styles.menuLink}>
            {isMinimal ? 'На головну' : 'Меню та замовлення'} ↗
          </Link>
        </div>

        <ContactLinks className={styles.mobileContacts} />

        <div className={styles.bottom}>
          <p>© Provans{location?.city && ` · ${location.city}`}</p>
          {!isMinimal && <p>Меню, ціни та пропозиції ілюстративні.</p>}
        </div>
      </div>
    </footer>
  )
}
