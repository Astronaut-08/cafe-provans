import { useSelector } from 'react-redux'
import { Navigate, Outlet, useLocation, useOutletContext } from 'react-router-dom'
import { useGetMeQuery } from './authApi'

// Це лише зручність інтерфейсу. Справжній захист: require_roles на бекенді.
export default function RequireAuth({ roles }) {
  const location = useLocation()
  // Передаємо далі контекст батьківського лейауту, інакше вкладені сторінки його не отримають
  const context = useOutletContext()
  const token = useSelector((state) => state.auth.accessToken)
  const { data: user, isError, refetch } = useGetMeQuery(undefined, { skip: !token })

  if (!token) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  if (!user) {
    return isError ? (
      <p>Не вдалося завантажити профіль. <button onClick={refetch}>Повторити</button></p>
    ) : (
      <p>Завантаження…</p>
    )
  }
  if (user.must_change_password && location.pathname !== '/change-password') {
    return <Navigate to="/change-password" replace />
  }
  // admin проходить скрізь, як і на бекенді
  if (roles && user.role !== 'admin' && !roles.includes(user.role)) {
    return <p>Недостатньо прав.</p>
  }
  return <Outlet context={context} />
}
