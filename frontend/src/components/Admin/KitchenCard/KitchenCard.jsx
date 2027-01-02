import { formatTime } from '../../../features/orders/dates'
import { FULFILLMENT, ORDER_STATUS } from '../../../features/orders/labels'
import { useChangeOrderStatusMutation, useGetOrderQuery } from '../../../features/orders/ordersApi'
import StatusBadge from '../../Shared/StatusBadge/StatusBadge'
import styles from './KitchenCard.module.css'

const ACTIONS = { preparing: 'Почати готувати', ready: 'Позначити готовим' }

export default function KitchenCard({ orderId, promotions }) {
  const { currentData: order, isError } = useGetOrderQuery(orderId, { pollingInterval: 30000, skipPollingIfUnfocused: true })
  const [changeStatus, { isLoading, error }] = useChangeOrderStatusMutation()

  if (!order) return <li className={styles.card}>{isError ? 'Не вдалося відкрити замовлення.' : 'Завантаження…'}</li>

  const badge = ORDER_STATUS[order.status]
  const next = order.allowed_statuses.find((status) => ACTIONS[status])

  return (
    <li className={styles.card} aria-label={`Замовлення ${order.order_number}`}>
      <div className={styles.head}>
        <h3>{order.order_number}</h3>
        <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge>
      </div>
      <p className={styles.meta}>
        {formatTime(order.created_at)} · {FULFILLMENT[order.fulfillment_type]} · {order.cutlery ? 'Прибори потрібні' : 'Без приборів'}
      </p>
      {order.customer_comment && (
        <p className={styles.wish}>
          <strong>Побажання гостя</strong>
          {order.customer_comment}
        </p>
      )}

      <ul className={styles.items}>
        {order.items.map((item) => {
          // Склад набору беремо з чинних акцій: у позиції замовлення є лише його назва
          const promo = item.promotion_id && promotions.find((p) => p.id === item.promotion_id)
          return (
            <li key={item.id}>
              <strong>{item.quantity} × {item.name}</strong>
              {promo && (
                <span>{promo.items.map((i) => (i.quantity > 1 ? `${i.quantity} × ${i.name}` : i.name)).join(' + ')}</span>
              )}
              {item.note && <em>{item.note}</em>}
            </li>
          )
        })}
      </ul>
      {order.staff_notes && <p className={styles.note}>{order.staff_notes}</p>}

      <div className={styles.footer}>
        {next ? (
          <button type="button" className="btn btn-primary" disabled={isLoading} onClick={() => changeStatus({ id: order.id, status: next })}>
            {ACTIONS[next]}
          </button>
        ) : (
          <p>Дій для кухаря немає.</p>
        )}
        {error && <p role="alert">{error.data?.error?.message ?? 'Не вдалося змінити статус'}</p>}
      </div>
    </li>
  )
}
