import { Link, useOutletContext } from 'react-router-dom'
import AdminOrderRow, { OrderTableHead } from '../../components/Admin/AdminOrderRow/AdminOrderRow'
import Icon from '../../components/Shared/Icon/Icon'
import StatusBadge from '../../components/Shared/StatusBadge/StatusBadge'
import { useGetMenuQuery } from '../../features/menu/menuApi'
import { dayRange, formatDayTitle, formatTime, toDateInput } from '../../features/orders/dates'
import { FULFILLMENT } from '../../features/orders/labels'
import { useGetOrdersQuery } from '../../features/orders/ordersApi'
import { useGetPromotionsQuery } from '../../features/promotions/promotionsApi'
import { useNow } from '../../hooks/useNow'
import { formatHours, formatPrice } from '../../utils/format'
import shared from './admin.module.css'
import styles from './OverviewPage.module.css'

const POLL = { pollingInterval: 15000, skipPollingIfUnfocused: true }

export default function OverviewPage() {
  const { venueId: chosenId, locations } = useOutletContext()
  // Коли заклад лише один, «усі» і є цей заклад: одразу показуємо його стоп-лист і години
  const venueId = chosenId ?? (locations.length === 1 ? locations[0].id : null)
  const now = useNow()
  const venue = locations.find((l) => l.id === venueId)

  // Незавершені беремо за всі дати, щоб учорашнє забуте замовлення не зникло з лічильників
  const { data: active = [] } = useGetOrdersQuery({ locationId: venueId, active: true }, POLL)
  const { data: today = [] } = useGetOrdersQuery({ locationId: venueId, ...dayRange(toDateInput(now)) }, POLL)
  const { currentData: menu } = useGetMenuQuery(venueId, { skip: !venueId })
  const { currentData: promotions = [] } = useGetPromotionsQuery(venueId, { skip: !venueId })

  const byStatus = (status) => active.filter((o) => o.status === status)
  const fresh = byStatus('new')
  const cooking = byStatus('preparing')
  const ready = byStatus('ready')
  const oldest = fresh.at(-1) // список від найновіших
  const done = today.filter((o) => o.status === 'completed').length
  const sum = today.filter((o) => o.status !== 'cancelled').reduce((total, o) => total + o.total_price, 0)

  const soldOut = menu?.categories.flatMap((c) => c.dishes).filter((d) => !d.is_available) ?? []
  const brokenPromos = promotions.filter((p) => p.has_unavailable_items)
  const numbers = (list) => list.slice(0, 2).map((o) => o.order_number).join(' та ')

  const cards = [
    { title: 'Нові замовлення', icon: 'inbox', value: fresh.length, text: 'Очікують підтвердження', link: 'Переглянути нові', to: '?status=new&date=all' },
    { title: 'На кухні', icon: 'pot', value: cooking.length, text: numbers(cooking) || 'Кухня вільна', link: 'Відкрити чергу', to: '?status=preparing&date=all' },
    { title: 'Готові до видачі', icon: 'shopping-bag', value: ready.length, text: ready[0] ? `${ready[0].order_number} · ${FULFILLMENT[ready[0].fulfillment_type].toLowerCase()}` : 'Поки нічого', link: 'Узгодити отримання', to: '?status=ready&date=all' },
    { title: 'Замовлень сьогодні', icon: 'clipboard', value: today.length, text: `Активних: ${today.filter((o) => !['completed', 'cancelled'].includes(o.status)).length} · завершених: ${done}`, link: 'Усі замовлення', to: '' },
  ]

  return (
    <>
      <div className={shared.head}>
        <div>
          <h1>Огляд роботи</h1>
          <p>{formatDayTitle(now)} · станом на {formatTime(now.toISOString())}</p>
        </div>
        <Link to="/admin/orders" className={`btn btn-primary ${shared.button}`}>
          <Icon name="arrow-right" size={16} /> До замовлень
        </Link>
      </div>

      <ul className={styles.cards}>
        {cards.map((card) => (
          <li key={card.title}>
            <p className={styles.cardTitle}>{card.title}<Icon name={card.icon} /></p>
            <p className={styles.value}>{card.value}</p>
            <p className={styles.cardText}>{card.text}</p>
            <Link to={`/admin/orders${card.to}`}>{card.link} →</Link>
          </li>
        ))}
      </ul>

      {oldest && (
        <Link to={`/admin/orders?date=all&order=${oldest.id}`} className={styles.alert}>
          <Icon name="warning" size={16} />
          Потрібна увага: {oldest.order_number} чекає підтвердження з {formatTime(oldest.created_at)}.
        </Link>
      )}

      <div className={styles.layout}>
        <section className={styles.recent}>
          <div className={styles.recentHead}>
            <h2>Останні замовлення</h2>
            <StatusBadge>Сьогодні · {today.length}</StatusBadge>
          </div>
          <OrderTableHead />
          <ul>
            {today.slice(0, 6).map((order) => (
              <AdminOrderRow key={order.id} order={order} to={`/admin/orders?order=${order.id}`} />
            ))}
          </ul>
          <p className={styles.sum}>
            <span>{today.length === 0 ? 'Сьогодні замовлень ще немає.' : `Показано: ${Math.min(today.length, 6)} з ${today.length}`}</span>
            <span>Сума за день без скасованих: {formatPrice(sum)}</span>
          </p>
        </section>

        <div className={styles.side}>
          <section className={styles.box}>
            <h2>Сьогодні важливо</h2>
            {!venueId && <p className={styles.muted}>Оберіть заклад зліва, щоб побачити стоп-лист і набори.</p>}
            {soldOut.map((dish) => (
              <div key={dish.id} className={styles.task}>
                <StatusBadge>Меню</StatusBadge>
                <h3>{dish.name}: немає в наявності</h3>
                <p>Перевірте залишок перед поверненням у меню.</p>
                <Link to="/admin/menu">Перейти до меню →</Link>
              </div>
            ))}
            {brokenPromos.map((promo) => (
              <div key={promo.id} className={styles.task}>
                <StatusBadge>Пропозиції</StatusBadge>
                <h3>«{promo.title}» недоступна</h3>
                <p>Частини набору зараз немає в наявності.</p>
              </div>
            ))}
            <div className={styles.task}>
              <StatusBadge tone="warning">Оплата</StatusBadge>
              <h3>Провайдер не підключений</h3>
              <p>Онлайн-оплата ще не активована.</p>
            </div>
          </section>

          {venue && (
            <section className={styles.box}>
              <h2>Режим роботи</h2>
              <dl>
                <div><dt>Заклад</dt><dd>{formatHours(venue) ?? 'не вказано'}</dd></div>
                {venue.is_open_now != null && (
                  <div><dt>Зараз</dt><dd>{venue.is_open_now ? 'Відчинено' : 'Зачинено'}</dd></div>
                )}
              </dl>
            </section>
          )}
        </div>
      </div>
    </>
  )
}
