import { useState } from 'react'
import { useSelectedLocation } from '../../../features/location/useSelectedLocation'
import { telHref } from '../../../utils/format'
import styles from './WaiterWidget.module.css'

// Поки що лише кнопка: чат підключимо, коли бекенд відкриє AI-ендпоінт
export default function WaiterWidget() {
  const [isOpen, setOpen] = useState(false)
  const { location } = useSelectedLocation()

  return (
    <div className={styles.widget}>
      {isOpen && (
        <div className={styles.panel} role="status">
          <p>AI-офіціант ще готується до роботи.</p>
          {location?.phone && <a href={telHref(location.phone)}>Зателефонувати: {location.phone}</a>}
        </div>
      )}
      <button type="button" className={styles.button} aria-expanded={isOpen} onClick={() => setOpen(!isOpen)}>
        <span className={styles.mark}>AI</span>
        <span className={styles.text}>
          <strong>AI-офіціант</strong>
          <small>Допоможу обрати</small>
        </span>
      </button>
    </div>
  )
}
