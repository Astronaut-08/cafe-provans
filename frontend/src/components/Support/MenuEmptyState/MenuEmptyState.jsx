import { useSelectedLocation } from '../../../features/location/useSelectedLocation'
import { telHref } from '../../../utils/format'
import Icon from '../../Shared/Icon/Icon'
import styles from './MenuEmptyState.module.css'

export default function MenuEmptyState({ onRetry }) {
  const { location } = useSelectedLocation()

  return (
    <div className={styles.box}>
      <span className={styles.icon}><Icon name="book-open" size={28} /></span>
      <h2>Меню тимчасово недоступне</h2>
      <p>
        Ми оновлюємо меню. Поки що в ньому немає опублікованих страв. Спробуйте перевірити ще раз
        або зв’яжіться з нами.
      </p>
      <div className={styles.actions}>
        <button type="button" className="btn btn-primary" onClick={onRetry}>
          Оновити сторінку <Icon name="update" size={16} />
        </button>
        {location?.phone && (
          <a className="btn btn-outline" href={telHref(location.phone)}>
            Зателефонувати <Icon name="phone" size={16} />
          </a>
        )}
      </div>
    </div>
  )
}
