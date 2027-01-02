import { Link } from 'react-router-dom'
import { formatPrice, telHref } from '../../../utils/format'
import Icon from '../../Shared/Icon/Icon'
import styles from './OrderPlaced.module.css'

const PAYMENT = { cash: 'готівкою', terminal: 'карткою через термінал' }

// Екран після прийнятого замовлення. Номер і суму віддав сервер: саме вони остаточні
// (ціни в меню могли змінитися, поки гість оформлював замовлення).
export default function OrderPlaced({ placed, location, onDone }) {
  const isPickup = placed.fulfillment === 'pickup'

  return (
    <section className={styles.placed} role="status" aria-labelledby="placed-title">
      <Icon name="sparkles" size={28} />
      <h2 id="placed-title">Дякуємо, замовлення прийнято</h2>

      <p className={styles.numberLabel}>Номер вашого замовлення</p>
      <p className={styles.number}>{placed.orderNumber}</p>

      <p className={styles.total}>
        До сплати при отриманні: <strong>{formatPrice(placed.total)}</strong>
        {PAYMENT[placed.paymentMethod] && ` (${PAYMENT[placed.paymentMethod]})`}
      </p>

      <p className={styles.text}>
        {isPickup
          ? `Забрати замовлення можна в закладі${location?.address ? `: ${location.address}` : ''}.`
          : 'Замовлення привеземо за вказаною адресою.'}
        {' '}Якщо потрібні уточнення, заклад зателефонує вам. Назвіть номер замовлення, якщо будете дзвонити самі.
      </p>

      <div className={styles.actions}>
        {location?.phone && (
          <a className="btn btn-outline" href={telHref(location.phone)}>
            <Icon name="phone" size={16} /> {location.phone}
          </a>
        )}
        <Link to="/menu" className="btn btn-primary" onClick={onDone}>
          Повернутися до меню <Icon name="arrow-right" size={16} />
        </Link>
      </div>
    </section>
  )
}
