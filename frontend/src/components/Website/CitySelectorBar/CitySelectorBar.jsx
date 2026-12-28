import CitySelect from './CitySelect'
import styles from './CitySelectorBar.module.css'

// Лише для телефона: на десктопі вибір міста живе в шапці
export default function CitySelectorBar() {
  return (
    <div className={styles.bar}>
      <div className={`container ${styles.inner}`}>
        <span>Ваше місто</span>
        <CitySelect wide />
      </div>
    </div>
  )
}
