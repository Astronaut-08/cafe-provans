import { useState } from 'react'
import { useSelector } from 'react-redux'
import { Link, NavLink } from 'react-router-dom'
import { selectCartCount, selectCartTotal } from '../../../features/cart/cartSlice'
import { useSelectedLocation } from '../../../features/location/useSelectedLocation'
import { formatHours, formatPrice } from '../../../utils/format'
import Icon from '../../Shared/Icon/Icon'
import CitySelect from '../CitySelectorBar/CitySelect'
import styles from './SiteHeader.module.css'

const links = [
  { to: '/', label: 'Головна' },
  { to: '/menu', label: 'Меню' },
  { to: '/offers', label: 'Пропозиції' },
  { to: '/about', label: 'Про нас' },
]

export default function SiteHeader() {
  const { location } = useSelectedLocation()
  const count = useSelector(selectCartCount)
  const total = useSelector(selectCartTotal)
  const [isOpen, setOpen] = useState(false)
  const hours = formatHours(location)
  const cartLabel = `Кошик: ${count}, ${formatPrice(total)}`

  return (
    <header className={styles.header}>
      <div className={`container ${styles.inner}`}>
        <button
          type="button"
          className={styles.burger}
          aria-label="Меню сайту"
          aria-expanded={isOpen}
          onClick={() => setOpen(!isOpen)}
        >
          <span /><span /><span />
        </button>

        <div className={styles.brand}>
          <Link to="/" className={styles.logo}>Provans</Link>
          <div className={styles.info}>
            <p className={styles.city}>Кафе{location?.city && ` · ${location.city}`}</p>
            {hours && <p>Щодня {hours}</p>}
          </div>
        </div>

        <nav className={`${styles.nav} ${isOpen ? styles.open : ''}`}>
          {links.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={styles.link}
              onClick={() => setOpen(false)}
            >
              {label}
            </NavLink>
          ))}
        </nav>

        <div className={styles.actions}>
          <CitySelect />
          <Link to="/checkout" className={styles.cart} aria-label={cartLabel}>
            <Icon name="shopping-bag" />
            <span>{formatPrice(total)}</span>
            <span className={styles.badge}>{count}</span>
          </Link>
        </div>

        <Link to="/checkout" className={styles.cartMobile} aria-label={cartLabel}>
          <Icon name="shopping-bag" size={20} />
          {count > 0 && <span>{count}</span>}
        </Link>
      </div>
    </header>
  )
}
