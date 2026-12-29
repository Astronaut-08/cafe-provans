import { Link } from 'react-router-dom'
import Icon from '../../Shared/Icon/Icon'
import styles from './NotFound.module.css'

export default function NotFound() {
  return (
    <div className={styles.box}>
      <p className={styles.code}>404</p>
      <p className={`eyebrow ${styles.eyebrow}`}>Трохи не туди</p>
      <h1>Цієї сторінки не знайшлося</h1>
      <p className={styles.text}>
        Можливо, посилання змінилося або в адресі є помилка. Повернімося туди, де вам знайомо.
      </p>
      <div className={styles.actions}>
        <Link to="/menu" className="btn btn-primary">
          Перейти до меню <Icon name="arrow-right" size={16} />
        </Link>
        <Link to="/" className="btn btn-outline">На головну</Link>
      </div>
    </div>
  )
}
