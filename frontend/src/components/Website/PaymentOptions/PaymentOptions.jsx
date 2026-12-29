import Icon from '../../Shared/Icon/Icon'
import styles from './PaymentOptions.module.css'

// Онлайн-оплати на бекенді ще немає, тому доступна лише оплата при отриманні
const OPTIONS = [
  { id: 'apple', label: 'Apple Pay' },
  { id: 'google', label: 'Google Pay' },
  { id: 'mono', label: 'Plata by mono' },
  { id: 'on_receipt', label: 'При отриманні', icon: 'shopping-bag', enabled: true },
]

export default function PaymentOptions() {
  return (
    <div>
      <p id="payment-title" className={styles.title}>
        <span className={styles.desktop}>Оплата</span>
        <span className={styles.mobile}>Як вам зручно оплатити?</span>
      </p>

      <div className={styles.list} role="radiogroup" aria-labelledby="payment-title">
        {OPTIONS.map((option) => (
          <label key={option.id} className={styles.option}>
            <input type="radio" name="payment" defaultChecked={option.enabled} disabled={!option.enabled} />
            {option.icon && <Icon name={option.icon} />}
            {option.label}
            {!option.enabled && <small>скоро</small>}
          </label>
        ))}
      </div>

      <p className={styles.note}>
        Обрано оплату при отриманні: попередня оплата не потрібна. Готівкою або карткою через термінал.
      </p>
    </div>
  )
}
