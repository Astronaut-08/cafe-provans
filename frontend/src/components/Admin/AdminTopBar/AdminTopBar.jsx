import { Link, useNavigate } from 'react-router-dom'
import AdminSearch from '../AdminSearch/AdminSearch'
import styles from './AdminTopBar.module.css'

export default function AdminTopBar() {
  const navigate = useNavigate()

  const search = (e) => {
    e.preventDefault()
    const term = new FormData(e.currentTarget).get('search').trim()
    navigate(term ? `/admin/orders?search=${encodeURIComponent(term)}` : '/admin/orders')
    e.currentTarget.reset()
  }

  return (
    <header className={styles.bar}>
      <form onSubmit={search} role="search">
        <AdminSearch className={styles.search} label="Пошук замовлень: номер, ім’я, телефон" maxLength={50} />
      </form>
      <Link to="/" className={styles.site}>Переглянути сайт ↗</Link>
    </header>
  )
}
