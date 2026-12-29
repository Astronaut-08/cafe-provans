import { Link } from 'react-router-dom'
import { formatPrice } from '../../../utils/format'
import Icon from '../../Shared/Icon/Icon'
import StatusBadge from '../../Shared/StatusBadge/StatusBadge'
import styles from './AdminMenuRow.module.css'

export function MenuTableHead() {
  return (
    <div className={`${styles.row} ${styles.head}`} aria-hidden="true">
      <span>Страва / категорія</span>
      <span>Міста</span>
      <span>Ціна</span>
      <span>Наявність</span>
    </div>
  )
}

export default function AdminMenuRow({ dish, category, cities, price, isAvailable, to, isSelected, onClick }) {
  const meta = [category, dish.weight && `${dish.weight} г`, dish.diameter && `${dish.diameter} см`]

  return (
    <li>
      <Link
        to={to}
        preventScrollReset
        onClick={onClick}
        className={`${styles.row} ${isSelected ? styles.selected : ''}`}
        aria-current={isSelected ? 'true' : undefined}
      >
        <span className={styles.dish}>
          <span className={styles.media}>
            {dish.image_url ? <img src={dish.image_url} alt="" loading="lazy" /> : <Icon name="utensils" size={20} />}
          </span>
          <span className={styles.title}>
            <strong>{dish.name}</strong>
            <small>{meta.filter(Boolean).join(' · ')}</small>
          </span>
        </span>
        <span className={styles.cities}>
          {cities.length > 0 ? cities.map((city) => <span key={city}>{city}</span>) : '—'}
        </span>
        <span className={styles.price}>{formatPrice(price)}</span>
        <span className={styles.state}>
          <StatusBadge tone={isAvailable ? 'success' : 'warning'}>{isAvailable ? 'Доступна' : 'Немає'}</StatusBadge>
        </span>
      </Link>
    </li>
  )
}
