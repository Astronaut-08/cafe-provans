import { useDispatch, useSelector } from 'react-redux'
import { Link, NavLink } from 'react-router-dom'
import { selectCartCount, selectCartTotal } from '../../../features/cart/cartSlice'
import { locationSelected } from '../../../features/location/locationSlice'
import { useSelectedLocation } from '../../../features/location/useSelectedLocation'
import styles from './SiteHeader.module.css'

const links = [
  { to: '/', label: 'Головна' },
  { to: '/menu', label: 'Меню' },
  { to: '/offers', label: 'Пропозиції' },
  { to: '/about', label: 'Про нас' },
]

const hhmm = (time) => time.slice(0, 5) // "10:00:00" -> "10:00"

export default function SiteHeader() {
  const dispatch = useDispatch()
  const { location, locations } = useSelectedLocation()
  const count = useSelector(selectCartCount)
  const total = useSelector(selectCartTotal)

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <div className={styles.brand}>
          <Link to="/" className={styles.logo}>Provans</Link>
          <div className={styles.info}>
            <p className={styles.city}>Кафе{location?.city && ` · ${location.city}`}</p>
            {location?.opening_time && location?.closing_time && (
              <p>Щодня {hhmm(location.opening_time)}–{hhmm(location.closing_time)}</p>
            )}
          </div>
        </div>

        <nav className={styles.nav}>
          {links.map(({ to, label }) => (
            <NavLink key={to} to={to} end={to === '/'} className={styles.link}>
              {label}
            </NavLink>
          ))}
        </nav>

        <div className={styles.actions}>
          <div className={styles.select}>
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

          <Link to="/checkout" className={styles.cart} aria-label={`Кошик: ${count}, ${total} грн`}>
            <svg className={styles.cartIcon} aria-hidden="true">
              <use href="/icons.svg#shopping-bag" />
            </svg>
            <span>{total.toLocaleString('uk-UA')} ₴</span>
            <span className={styles.badge}>{count}</span>
          </Link>
        </div>
      </div>
    </header>
  )
}