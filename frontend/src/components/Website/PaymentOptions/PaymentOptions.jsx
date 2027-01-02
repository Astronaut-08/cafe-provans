import { useField } from 'formik'
import Icon from '../../Shared/Icon/Icon'
import styles from './PaymentOptions.module.css'

// Онлайн-оплати на бекенді ще немає, тому доступна лише оплата при отриманні (значення збігаються
// з payment_method бекенду: cash і terminal)
const OPTIONS = [
  { id: 'apple', label: 'Apple Pay' },
  { id: 'google', label: 'Google Pay' },
  { id: 'mono', label: 'Plata by mono' },
  { id: 'cash', label: 'Готівкою при отриманні', enabled: true },
  { id: 'terminal', label: 'Карткою через термінал', enabled: true },
]

// Окремий компонент, бо useField не можна викликати в циклі
function Option({ option }) {
  const [field] = useField({ name: 'payment', type: 'radio', value: option.id })
  return (
    <label className={styles.option}>
      <input type="radio" {...field} disabled={!option.enabled} />
      {option.icon && <Icon name={option.icon} />}
      {option.label}
      {!option.enabled && <small>скоро</small>}
    </label>
  )
}

export default function PaymentOptions() {
  return (
    <div>
      <p id="payment-title" className={styles.title}>
        <span className={styles.desktop}>Оплата</span>
        <span className={styles.mobile}>Як вам зручно оплатити?</span>
      </p>

      <div className={styles.list} role="radiogroup" aria-labelledby="payment-title">
        {OPTIONS.map((option) => <Option key={option.id} option={option} />)}
      </div>

      <p className={styles.note}>
        Попередня оплата не потрібна: заплатите на місці, у закладі чи кур’єру.
      </p>
    </div>
  )
}
