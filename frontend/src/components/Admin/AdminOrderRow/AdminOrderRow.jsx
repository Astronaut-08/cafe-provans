import { Link } from 'react-router-dom'
import { formatDate, formatTime, toDateInput } from '../../../features/orders/dates'
import { useNow } from '../../../hooks/useNow'
import { FULFILLMENT, ORDER_STATUS, PAYMENT_STATUS } from '../../../features/orders/labels'
import { formatPrice } from '../../../utils/format'
import StatusBadge from '../../Shared/StatusBadge/StatusBadge'
import styles from './AdminOrderRow.module.css'

export function OrderTableHead() {
  return (
    <div className={`${styles.row} ${styles.head}`} aria-hidden="true">
      <span>№ / час</span>
      <span>Гість / отримання</span>
      <span>Виконання</span>
      <span>Оплата</span>
      <span>Разом</span>
    </div>
  )
}

export default function AdminOrderRow({ order, to, isSelected, onClick }) {
  const status = ORDER_STATUS[order.status]
  // Для не сьогоднішніх замовлень показуємо ще й дату
  const now = useNow()
  const created = new Date(order.created_at)
  const isToday = toDateInput(created) === toDateInput(now)

  return (
    <li>
      <Link
        to={to}
        preventScrollReset
        onClick={onClick}
        className={`${styles.row} ${isSelected ? styles.selected : ''}`}
        aria-current={isSelected ? 'true' : undefined}
      >
        <span className={styles.number}>
          <strong>{order.order_number}</strong>
          <small>{!isToday && `${formatDate(order.created_at)} · `}{formatTime(order.created_at)}</small>
        </span>
        <span className={styles.guest}>
          {order.customer_name ?? order.customer_phone}
          <small>
            {FULFILLMENT[order.fulfillment_type]}
            {order.customer_comment && ' · є коментар'}
            {order.cutlery && ' · прибори'}
          </small>
        </span>
        <span className={styles.status}><StatusBadge tone={status.tone}>{status.label}</StatusBadge></span>
        <span className={styles.payment}>{PAYMENT_STATUS[order.payment_status]}</span>
        <span className={styles.total}>{formatPrice(order.total_price)}</span>
      </Link>
    </li>
  )
}
