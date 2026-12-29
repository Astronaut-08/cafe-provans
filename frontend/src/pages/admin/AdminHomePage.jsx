import { Navigate, useOutletContext } from 'react-router-dom'
import OverviewPage from './OverviewPage'

// Кухарю огляд не потрібен: одразу показуємо чергу замовлень
export default function AdminHomePage() {
  const { user } = useOutletContext()
  return user.role === 'chef' ? <Navigate to="orders" replace /> : <OverviewPage />
}
