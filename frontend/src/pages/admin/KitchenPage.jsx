import { useOutletContext } from 'react-router-dom'
import KitchenCard from '../../components/Admin/KitchenCard/KitchenCard'
import StatusBadge from '../../components/Shared/StatusBadge/StatusBadge'
import { useGetOrdersQuery } from '../../features/orders/ordersApi'
import { useGetPromotionsQuery } from '../../features/promotions/promotionsApi'
import shared from './admin.module.css'
import styles from './KitchenPage.module.css'

const COLUMNS = [
  { status: 'confirmed', title: 'Підтверджено', hint: 'Можна брати в роботу', tone: 'warning' },
  { status: 'preparing', title: 'У роботі', hint: 'Вже готуються', tone: 'progress' },
  { status: 'ready', title: 'Готово', hint: 'Очікують видачі', tone: 'success' },
]

export default function KitchenPage() {
  const { venueId, locations } = useOutletContext()
  const { currentData: orders, isError, refetch } = useGetOrdersQuery(
    { locationId: venueId, active: true },
    { pollingInterval: 10000 },
  )
  const { currentData: promotions = [] } = useGetPromotionsQuery(venueId, { skip: !venueId })
  const city = locations.find((l) => l.id === venueId)?.city

  return (
    <>
      <div className={shared.head}>
        <div>
          <h1>Черга кухні</h1>
          <p>Страви та примітки до позицій. Дії залежать від поточного статусу замовлення.</p>
        </div>
        <StatusBadge tone="success">{city && `${city} · `}активні замовлення</StatusBadge>
      </div>

      {isError && (
        <p className={shared.status}>
          Не вдалося оновити чергу. <button type="button" onClick={refetch}>Повторити</button>
        </p>
      )}
      {!orders && !isError && <p className={shared.status}>Завантаження…</p>}

      {orders && (
        <div className={styles.board}>
          {COLUMNS.map((column) => {
            // Список приходить від найновіших, а в черзі першим має бути найдавніше
            const list = orders.filter((o) => o.status === column.status).reverse()
            return (
              <section key={column.status} className={styles.column} aria-label={column.title}>
                <div className={styles.head}>
                  <h2>{column.title}</h2>
                  <StatusBadge tone={column.tone}>{list.length}</StatusBadge>
                </div>
                <p>{column.hint}</p>
                <ul>
                  {list.map((o) => <KitchenCard key={o.id} orderId={o.id} promotions={promotions} />)}
                </ul>
              </section>
            )
          })}
        </div>
      )}
    </>
  )
}
