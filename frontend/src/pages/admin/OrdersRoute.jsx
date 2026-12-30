import { useOutletContext } from 'react-router-dom'
import KitchenPage from './KitchenPage'
import OrdersPage from './OrdersPage'

// Кухар бачить дошку черги, офіціант і адмін список із карткою замовлення
export default function OrdersRoute() {
  const { user } = useOutletContext()
  return user.role === 'chef' ? <KitchenPage /> : <OrdersPage />
}
