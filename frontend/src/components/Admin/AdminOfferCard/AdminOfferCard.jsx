import { Link } from 'react-router-dom'
import { OFFER_STATE, scheduleText } from '../../../features/offers/describe'
import { formatPrice } from '../../../utils/format'
import Icon from '../../Shared/Icon/Icon'
import StatusBadge from '../../Shared/StatusBadge/StatusBadge'
import styles from './AdminOfferCard.module.css'

export default function AdminOfferCard({ offer, details, cities, to, isSelected, onClick }) {
  const state = OFFER_STATE[details.state]
  const autoPaused = offer.status === 'active' && details.state === 'paused'

  return (
    <li>
      <Link
        to={to}
        preventScrollReset
        onClick={onClick}
        className={`${styles.card} ${isSelected ? styles.selected : ''}`}
        aria-current={isSelected ? 'true' : undefined}
      >
        <div className={styles.media}>
          {details.image ? <img src={details.image} alt="" loading="lazy" /> : <Icon name="tag" size={28} />}
        </div>
        <div className={styles.info}>
          <div className={styles.head}>
            <h2>{offer.title}</h2>
            <StatusBadge tone={state.tone}>{state.label}</StatusBadge>
          </div>
          <p>{details.composition || 'Склад ще не заданий'}</p>
          <p className={styles.muted}>{details.meta}</p>
          {details.items.length > 0 && (
            <p className={styles.price}>
              {formatPrice(details.price)}
              {details.total > details.price && <s>{formatPrice(details.total)}</s>}
            </p>
          )}
        </div>
        <div className={styles.footer}>
          <p className={styles.cities}>Міста: {cities.join(', ') || 'не обрані'}</p>
          <p className={styles.muted}>
            {autoPaused ? `Призупинено · немає: ${details.missing.join(', ')}` : scheduleText(offer)}
          </p>
          <span>{isSelected ? 'Редагується' : 'Редагувати →'}</span>
        </div>
      </Link>
    </li>
  )
}
