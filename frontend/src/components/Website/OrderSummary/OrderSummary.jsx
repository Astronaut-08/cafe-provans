import { useField } from 'formik'
import { formatPrice, plural } from '../../../utils/format'
import Icon from '../../Shared/Icon/Icon'
import styles from './OrderSummary.module.css'

// Права колонка кошика: підсумок, згода та головна кнопка.
// `error`: невдала відправка ({ message, unavailable }), `onRemoveUnavailable` прибирає з кошика те, чого вже немає.
export default function OrderSummary({
  lines, subtotal, fulfillment, check, needsCheck, isChecking, isBelowMinimum, isSending, error, onRemoveUnavailable,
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

      {/* disabled під час відправки: друге натискання не створить друге замовлення */}
      <button
        type="submit"
        className={`btn btn-primary ${styles.submit}`}
        disabled={isChecking || isBelowMinimum || isSending}
      >
        {isSending ? 'Надсилаємо…' : isChecking ? 'Перевіряємо…' : needsCheck ? 'Перевірити адресу' : 'Надіслати офіціанту'}
        <Icon name="arrow-right" size={16} />
      </button>

      <p className={styles.fine}>
        Оплата при отриманні: готівкою або карткою через термінал. Після відправки покажемо номер замовлення.
      </p>

      {error && (
        <div className={styles.failed} role="alert">
          <p>{error.message}</p>
          {error.unavailable.length > 0 && (
            <>
              <ul>
                {error.unavailable.map((item) => (
                  <li key={item.key}>{item.name ?? 'Позиція'}: {item.reason}</li>
                ))}
              </ul>
              <button type="button" className="btn btn-outline" onClick={onRemoveUnavailable}>
                Прибрати з кошика
              </button>
            </>
          )}
        </div>
      )}
    </aside>
  )
}
