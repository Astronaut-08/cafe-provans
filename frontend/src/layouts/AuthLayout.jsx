import { Link } from 'react-router-dom'
import Icon from '../components/Shared/Icon/Icon'
import { useSelectedLocation } from '../features/location/useSelectedLocation'
import styles from './AuthLayout.module.css'

// Сторінки входу й зміни пароля: без шапки та кошика гостьового сайту
export default function AuthLayout({ children }) {
  const { location } = useSelectedLocation()

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.logo}>Provans</p>
          <p className="eyebrow">Керування сайтом</p>
        </div>
        <Link to="/" className={styles.back}>
          <Icon name="arrow-left" size={16} /> Повернутися на сайт
        </Link>
      </header>
      <main className={styles.main}>{children}</main>
      <footer className={styles.footer}>Provans{location?.city && ` · ${location.city}`}</footer>
    </div>
  )
}
