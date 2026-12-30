import { useEffect, useRef } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import Icon from '../../Shared/Icon/Icon'
import styles from './AdminSidebar.module.css'

const ROLE_NAMES = { admin: 'Адміністратор', waiter: 'Офіціант', chef: 'Кухар' }

// roles: кому пункт показувати (адмін бачить усе)
const ITEMS = [
  { to: '/admin', label: 'Огляд', icon: 'dashboard', roles: ['waiter'], end: true },
  { to: '/admin/orders', label: 'Замовлення', icon: 'clipboard', roles: ['waiter', 'chef'], badge: true },
  { to: '/admin/menu', label: 'Меню', icon: 'utensils', roles: ['waiter'] },
  { to: '/admin/offers', label: 'Пропозиції', icon: 'tag', roles: [] },
  { to: '/admin/ai', label: 'AI-офіціант', icon: 'sparkles', roles: [] },
  { to: '/admin/settings', label: 'Налаштування', icon: 'settings', roles: [] },
]

export default function AdminSidebar({ user, newOrders, venue, onLogout, items: all = ITEMS, subtitle = 'Керування сайтом' }) {
  const items = all.filter((i) => user.role === 'admin' || i.roles.includes(user.role))
  const nav = useRef(null)
  const { pathname } = useLocation()

  // На телефоні пункти стоять в один ряд із прокруткою: активний має бути видно
  useEffect(() => {
    // чекаємо шрифти: з ними пункти ширші, і позиція інакше була б неточною
    document.fonts.ready.then(() => {
      const active = nav.current?.querySelector('[aria-current="page"]')
      if (!active) return
      const box = nav.current.getBoundingClientRect()
      nav.current.scrollLeft += active.getBoundingClientRect().left - box.left - (box.width - active.offsetWidth) / 2
    })
  }, [pathname, newOrders]) // лічильник з’являється пізніше й зсуває пункти

  return (
    <aside className={styles.sidebar}>
      <div className={styles.brand}>
        <p className={styles.logo}>Provans</p>
        <p className="eyebrow">{subtitle}</p>
      </div>

      <nav ref={nav} className={styles.nav} aria-label="Розділи адмінки">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => `${styles.link} ${isActive ? styles.active : ''}`}
          >
            <Icon name={item.icon} />
            {item.label}
            {item.badge && newOrders > 0 && (
              <span className={styles.badge} aria-label={`нових: ${newOrders}`}>{newOrders}</span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className={styles.venue}>{venue}</div>

      <div className={styles.user}>
        <span className={styles.avatar} aria-hidden="true">{user.full_name.charAt(0)}</span>
        <div className={styles.name}>
          <strong>{user.full_name}</strong>
          <small>{ROLE_NAMES[user.role]}</small>
        </div>
        <button type="button" aria-label="Вийти" title="Вийти" onClick={onLogout}>
          <Icon name="logout" />
        </button>
      </div>
    </aside>
  )
}
