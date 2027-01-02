import { useState } from 'react'
import { useGetMenuQuery } from '../../../features/menu/menuApi'
import { formatDate, formatTime } from '../../../features/orders/dates'
import { FULFILLMENT, ORDER_SOURCE, ORDER_STATUS } from '../../../features/orders/labels'
import {
  useChangeOrderStatusMutation,
  useGetOrderQuery,
  useUpdateOrderNotesMutation,
} from '../../../features/orders/ordersApi'
import { formatPrice, plural, telHref } from '../../../utils/format'
import Icon from '../../Shared/Icon/Icon'
import StatusBadge from '../../Shared/StatusBadge/StatusBadge'
import PaymentSummary from '../PaymentSummary/PaymentSummary'
import styles from './OrderDetails.module.css'

// Картка замовлення. Батько задає key={orderId}, тож чернетки не переїжджають між замовленнями
export default function OrderDetails({ orderId, role, locations }) {
  const { currentData: order, isError } = useGetOrderQuery(orderId, { pollingInterval: 15000, skipPollingIfUnfocused: true })
  const { currentData: menu } = useGetMenuQuery(order?.location_id, { skip: !order })
  const [changeStatus, status] = useChangeOrderStatusMutation()
  const [updateNotes, notes] = useUpdateOrderNotesMutation()
  const [draft, setDraft] = useState(null) // null: показуємо збережену нотатку
  const [isCancelling, setCancelling] = useState(false)
  const [reason, setReason] = useState('')

  if (!order) {
    return <div className={styles.panel}>{isError ? 'Не вдалося відкрити замовлення.' : 'Завантаження…'}</div>
  }

  const dishes = menu?.categories.flatMap((c) => c.dishes) ?? []
  const venue = locations.find((l) => l.id === order.location_id)
  const canEdit = role !== 'chef'
  const badge = ORDER_STATUS[order.status]
  const note = draft ?? order.staff_notes ?? ''
  const forward = order.allowed_statuses.filter((s) => s !== 'cancelled')
  const canCancel = order.allowed_statuses.includes('cancelled')

  const saveNote = async () => {
    const result = await updateNotes({ id: order.id, staffNotes: note })
    if (!result.error) setDraft(null)
  }

  return (
    <article className={styles.panel} aria-label={`Замовлення ${order.order_number}`}>
      <header className={styles.header}>
        <div>
          <h2>{order.order_number}</h2>
          <p>{formatDate(order.created_at)} · {formatTime(order.created_at)} · {ORDER_SOURCE[order.source]}</p>
        </div>
        <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge>
      </header>

      <div className={styles.guest}>
        <strong>{order.customer.full_name ?? 'Гість'}</strong>
        <a href={telHref(order.customer.phone)}>{order.customer.phone}</a>
      </div>

      <section className={styles.wishes} aria-label="Побажання гостя">
        <h3>Побажання гостя</h3>
        <p>{order.cutlery ? 'Потрібні прибори' : 'Прибори не потрібні'}</p>
        {order.customer_comment ? <p className={styles.comment}>{order.customer_comment}</p> : <p className={styles.muted}>Коментаря немає.</p>}
      </section>

      <section className={styles.block}>
        <h3>Склад замовлення · {plural(order.items.length, ['позиція', 'позиції', 'позицій'])}</h3>
        <ul className={styles.items}>
          {order.items.map((item) => {
            const dish = dishes.find((d) => d.id === item.dish_id)
            const size = [dish?.weight && `${dish.weight} г`, dish?.diameter && `${dish.diameter} см`]
            return (
              <li key={item.id}>
                <div className={styles.media}>
                  {dish?.image_url ? <img src={dish.image_url} alt="" /> : <Icon name="utensils" size={20} />}
                </div>
                <div>
                  <p className={styles.itemName}>{item.name}</p>
                  <p className={styles.muted}>
                    {[...size.filter(Boolean), `${item.quantity} × ${formatPrice(item.unit_price)}`].join(' · ')}
                  </p>
                  {item.note && <p className={styles.itemNote}>{item.note}</p>}
                </div>
                <p>{formatPrice(item.line_total)}</p>
              </li>
            )
          })}
        </ul>
      </section>

      <dl className={styles.totals}>
        <div><dt>За страви</dt><dd>{formatPrice(order.subtotal_price)}</dd></div>
        <div><dt>Доставка</dt><dd>{formatPrice(order.delivery_price)}</dd></div>
        <div><dt>Разом до сплати</dt><dd>{formatPrice(order.total_price)}</dd></div>
      </dl>

      <section className={styles.fulfillment}>
        <div className={styles.titleRow}>
          <h3>{FULFILLMENT[order.fulfillment_type]}{venue?.city && ` · ${venue.city}`}</h3>
          {order.delivery_zone && <StatusBadge tone="warning">{order.delivery_zone.name}</StatusBadge>}
        </div>
        <p className={styles.muted}>
          {order.delivery_address ?? venue?.address ?? 'Отримання в закладі.'}
        </p>
      </section>

      {canEdit ? (
        <section className={styles.note}>
          <label htmlFor="staff-note">Нотатка персоналу</label>
          <textarea id="staff-note" rows={2} maxLength={1000} value={note} onChange={(e) => setDraft(e.target.value)} />
          <button type="button" className="btn btn-outline" disabled={draft === null || notes.isLoading} onClick={saveNote}>
            Зберегти нотатку
          </button>
          {notes.error && <p role="alert">{notes.error.data?.error?.message ?? 'Не вдалося зберегти'}</p>}
        </section>
      ) : (
        order.staff_notes && <p className={styles.kitchenNote}>{order.staff_notes}</p>
      )}

      <PaymentSummary order={order} canConfirm={canEdit} />

      <section className={styles.history}>
        <h3>Історія</h3>
        <ol>
          {order.history.map((h) => (
            <li key={`${h.status}-${h.created_at}`}>
              {formatTime(h.created_at)} · {ORDER_STATUS[h.status].label}
              {h.changed_by && ` · ${h.changed_by.full_name}`}
              {h.comment && ` · ${h.comment}`}
            </li>
          ))}
        </ol>
      </section>

      {order.allowed_statuses.length > 0 && (
        <section className={styles.actions}>
          <h3>Доступні дії зі статусом</h3>
          {isCancelling ? (
            <>
              {order.payment_status === 'paid' && (
                <p className={styles.warning}>Замовлення оплачене: після скасування оплата позначиться як повернена. Поверніть гроші гостю.</p>
              )}
              <input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Причина (необов’язково)"
                aria-label="Причина скасування"
                maxLength={250}
              />
              <div>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={status.isLoading}
                  onClick={() => changeStatus({ id: order.id, status: 'cancelled', comment: reason })}
                >
                  Скасувати замовлення
                </button>
                <button type="button" className="btn btn-outline" onClick={() => setCancelling(false)}>Не скасовувати</button>
              </div>
            </>
          ) : (
            <div>
              {forward.map((target) => (
                <button
                  key={target}
                  type="button"
                  className="btn btn-primary"
                  disabled={status.isLoading}
                  onClick={() => changeStatus({ id: order.id, status: target })}
                >
                  {ORDER_STATUS[target].action}
                </button>
              ))}
              {canCancel && (
                <button type="button" className="btn btn-outline" onClick={() => setCancelling(true)}>Скасувати</button>
              )}
            </div>
          )}
          {order.status === 'ready' && order.payment_status !== 'paid' && order.fulfillment_type === 'pickup' && canEdit && (
            <p className={styles.muted}>Щоб завершити, спершу підтвердьте отримання оплати.</p>
          )}
          {status.error && <p role="alert">{status.error.data?.error?.message ?? 'Не вдалося змінити статус'}</p>}
        </section>
      )}
    </article>
  )
}
