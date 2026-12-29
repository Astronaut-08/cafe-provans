import { useEffect, useRef, useState } from 'react'
import { useOutletContext, useSearchParams } from 'react-router-dom'
import AdminOrderRow, { OrderTableHead } from '../../components/Admin/AdminOrderRow/AdminOrderRow'
import AdminSearch from '../../components/Admin/AdminSearch/AdminSearch'
import OrderDetails from '../../components/Admin/OrderDetails/OrderDetails'
import Icon from '../../components/Shared/Icon/Icon'
import { dayRange, toDateInput } from '../../features/orders/dates'
import { ORDER_STATUS } from '../../features/orders/labels'
import { useGetOrdersQuery } from '../../features/orders/ordersApi'
import { useDebounced } from '../../hooks/useDebounced'
import { useNow } from '../../hooks/useNow'
import shared from './admin.module.css'
import styles from './OrdersPage.module.css'

// Ці вкладки видно завжди, решту — лише коли там щось є
const ALWAYS_SHOWN = ['new', 'preparing', 'ready', 'completed']

export default function OrdersPage() {
  const { user, venueId, locations } = useOutletContext()
  // Фільтри живуть в адресі: на них можна послатися й повернутися кнопкою «Назад»
  const [params, setParams] = useSearchParams()
  const search = params.get('search') ?? ''
  const status = params.get('status') ?? 'all'
  const now = useNow()
  const date = params.get('date') ?? toDateInput(now)
  const selectedId = Number(params.get('order')) || null
  const [payment, setPayment] = useState('all')
  const [fulfillment, setFulfillment] = useState('all')
  const details = useRef(null)

  const link = (changes) => {
    const next = new URLSearchParams(params)
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)))
    return `?${next}`
  }
  // flushSync: інакше поле пошуку оновлюється із запізненням і може губити літери
  const update = (changes) =>
    setParams(new URLSearchParams(link(changes)), { replace: true, preventScrollReset: true, flushSync: true })

  // Пошук іде по всіх датах; date=all показує всі незавершені та завершені без обмеження дати
  const term = useDebounced(search.trim())
  const range = term || date === 'all' ? {} : dayRange(date)
  const { currentData: orders, isError, refetch } = useGetOrdersQuery(
    { locationId: venueId, search: term, ...range },
    { pollingInterval: 15000, skipPollingIfUnfocused: true },
  )

  const byFilters = (orders ?? []).filter(
    (o) =>
      (payment === 'all' || (payment === 'paid' ? o.payment_status === 'paid' : ['unpaid', 'pending'].includes(o.payment_status))) &&
      (fulfillment === 'all' || o.fulfillment_type === fulfillment),
  )
  const count = (key) => byFilters.filter((o) => o.status === key).length
  const tabs = Object.keys(ORDER_STATUS).filter((key) => ALWAYS_SHOWN.includes(key) || count(key) > 0 || key === status)
  const shown = status === 'all' ? byFilters : byFilters.filter((o) => o.status === status)

  // Відкриваємо перше замовлення один раз. Далі вибір змінює лише людина: інакше нове
  // замовлення підмінило б картку просто перед натисканням кнопки
  // Поки пошук ще «наздоганяє» поле, список старий: з нього не вибираємо
  const firstId = term === search.trim() ? shown[0]?.id : undefined
  useEffect(() => {
    if (!selectedId && firstId) {
      setParams((p) => {
        p.set('order', firstId)
        return p
      }, { replace: true, preventScrollReset: true })
    }
  }, [selectedId, firstId, setParams])

  // На вузькому екрані картка під списком
  const scrollToDetails = () => {
    if (window.matchMedia('(max-width: 1200px)').matches) {
      setTimeout(() => details.current?.scrollIntoView({ behavior: 'smooth' }), 50)
    }
  }

  return (
    <>
      <div className={shared.head}>
        <div>
          <h1>Замовлення</h1>
          <p>Переглядайте замовлення, змінюйте їхній статус і фіксуйте оплату при отриманні.</p>
        </div>
        <div className={shared.actions}>
          <label className={styles.date}>
            <Icon name="calendar" size={16} />
            <input
              type="date"
              aria-label="Дата замовлень"
              value={date === 'all' ? '' : date}
              onChange={(e) => update({ date: e.target.value || 'all', order: null })}
            />
            {date === 'all' && <span>усі дати</span>}
          </label>
          {user.role !== 'chef' && (
            <button type="button" className={`btn btn-primary ${shared.button}`} disabled title="Форму буде додано пізніше">
              Нове замовлення
            </button>
          )}
        </div>
      </div>

      <div className={shared.chips}>
        {['all', ...tabs].map((key) => (
          <button
            key={key}
            type="button"
            className={shared.chip}
            aria-pressed={status === key}
            onClick={() => update({ status: key === 'all' ? null : key })}
          >
            {key === 'all' ? `Усі · ${byFilters.length}` : `${ORDER_STATUS[key].tab} · ${count(key)}`}
          </button>
        ))}
      </div>

      <div className={styles.layout}>
        <section className={styles.list}>
          <AdminSearch
            label="Номер, ім’я або телефон гостя"
            value={search}
            maxLength={50}
            onChange={(e) => update({ search: e.target.value, order: null })}
          />
          <div className={styles.filters}>
            <select aria-label="Статус оплати" value={payment} onChange={(e) => setPayment(e.target.value)}>
              <option value="all">Усі статуси оплати</option>
              <option value="paid">Оплачені</option>
              <option value="unpaid">Не оплачені</option>
            </select>
            <select aria-label="Спосіб отримання" value={fulfillment} onChange={(e) => setFulfillment(e.target.value)}>
              <option value="all">Усі способи отримання</option>
              <option value="pickup">Самовивіз</option>
              <option value="delivery">Доставка</option>
            </select>
          </div>

          {isError && (
            <p className={shared.status}>
              Не вдалося завантажити замовлення. <button type="button" onClick={refetch}>Повторити</button>
            </p>
          )}
          {!orders && !isError && <p className={shared.status}>Завантаження…</p>}
          {orders && (
            <>
              <OrderTableHead />
              <ul className={styles.rows}>
                {shown.map((order) => (
                  <AdminOrderRow
                    key={order.id}
                    order={order}
                    to={link({ order: order.id })}
                    isSelected={order.id === selectedId}
                    onClick={scrollToDetails}
                  />
                ))}
              </ul>
              <p className={styles.count}>
                {shown.length > 0 ? `Показано замовлень: ${shown.length}` : 'Замовлень за цими умовами немає.'}
                {orders.length === 200 && ' · це ліміт списку, уточніть пошук або дату'}
              </p>
            </>
          )}

          <p className={shared.info}>
            <Icon name="info" size={16} />
            Пошук працює за номером, іменем або телефоном по всіх датах. Список оновлюється автоматично.
          </p>
        </section>

        <div ref={details}>
          {selectedId && (
            <OrderDetails key={selectedId} orderId={selectedId} role={user.role} locations={locations} />
          )}
        </div>
      </div>
    </>
  )
}
