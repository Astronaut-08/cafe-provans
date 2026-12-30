import { Link, useNavigate } from 'react-router-dom'
import AdminSearch from '../AdminSearch/AdminSearch'
import styles from './AdminTopBar.module.css'

// minimal: на робочому місці кухаря ні пошуку, ні посилання на сайт
export default function AdminTopBar({ minimal }) {
  const navigate = useNavigate()

  const search = (e) => {
    e.preventDefault()
    const term = new FormData(e.currentTarget).get('search').trim()
    navigate(term ? `/admin/orders?search=${encodeURIComponent(term)}` : '/admin/orders')
    e.currentTarget.reset()
  }

  if (minimal) return <header className={`${styles.bar} ${styles.minimal}`} />

  return (
    <header className={styles.bar}>
      <form onSubmit={search} role="search">
        <AdminSearch className={styles.search} label="Пошук замовлень: номер, ім’я, телефон" maxLength={50} />
      </form>
      <Link to="/" className={styles.site}>Переглянути сайт ↗</Link>
    </header>
  )
}
