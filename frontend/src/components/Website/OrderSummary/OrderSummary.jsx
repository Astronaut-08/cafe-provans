import { useField } from 'formik'
import { formatPrice, plural, telHref } from '../../../utils/format'
import Icon from '../../Shared/Icon/Icon'
import styles from './OrderSummary.module.css'

// Права колонка кошика: підсумок, згода та головна кнопка
export default function OrderSummary({
  lines, subtotal, fulfillment, check, needsCheck, isChecking, isBelowMinimum, isSent, phone,
}) {
  const [consent, consentMeta] = useField({ name: 'consent', type: 'checkbox' })
  const isPickup = fulfillment === 'pickup'
  const zone = !isPickup && check?.deliverable ? check.zone : null
  const delivery = zone ? check.delivery_price : 0
  const total = subtotal + delivery

  let hint = 'Вкажіть адресу: визначимо зону, тариф і остаточну суму до оплати. Якщо адреса поза зонами — оберіть самовивіз.'
  if (isPickup) hint = `Самовивіз без доставки. До сплати при отриманні — ${formatPrice(total)}.`
  else if (zone) hint = `Доставка: ${zone.name}. До сплати при отриманні — ${formatPrice(total)}.`

  return (
    <aside className={styles.summary} aria-labelledby="summary-title">
      <h2 id="summary-title">Разом до сплати</h2>

      <dl className={styles.rows}>
        <div>
          <dt>Страви · {plural(lines, ['позиція', 'позиції', 'позицій'])}</dt>
          <dd>{formatPrice(subtotal)}</dd>
        </div>
        <div>
          <dt>{isPickup ? 'Самовивіз' : 'Доставка'}</dt>
          <dd className={styles.muted}>
            {isPickup ? formatPrice(0) : !zone ? 'За адресою' : delivery ? formatPrice(delivery) : 'Безкоштовно'}
          </dd>
        </div>
      </dl>

      <p className={styles.total}>
        <span>{isPickup || zone ? 'Разом' : 'За страви'}</span>
        <strong>{formatPrice(total)}</strong>
      </p>

      <p className={styles.hint}>{hint}</p>

      <div className={styles.consent}>
        <label>
          <input type="checkbox" {...consent} />
          Погоджуюся на обробку даних для оформлення цього замовлення.
        </label>
        {consentMeta.touched && consentMeta.error && (
          <p className={styles.error} role="alert">{consentMeta.error}</p>
        )}
      </div>

      <button type="submit" className={`btn btn-primary ${styles.submit}`} disabled={isChecking || isBelowMinimum}>
        {isChecking ? 'Перевіряємо…' : needsCheck ? 'Перевірити адресу' : 'Надіслати офіціанту'}
        <Icon name="arrow-right" size={16} />
      </button>

      <p className={styles.fine}>
        Оплата при отриманні. Прийом замовлень із сайту ще не підключено — після перевірки даних покажемо
        номер, за яким передати замовлення.
      </p>

      {isSent && (
        <div className={styles.sent} role="status">
          <p>Дані заповнено правильно, але сайт ще не надсилає замовлення. Кошик збережено.</p>
          {phone && (
            <a className="btn btn-outline" href={telHref(phone)}>
              Зателефонувати: {phone}
            </a>
          )}
        </div>
      )}
    </aside>
  )
}
