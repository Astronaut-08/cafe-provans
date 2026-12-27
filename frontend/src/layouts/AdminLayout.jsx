import { useSelector } from 'react-redux'
import { NavLink, Outlet } from 'react-router-dom'
import { useGetMeQuery, useLogoutMutation } from '../features/auth/authApi'

export default function AdminLayout() {
  const { data: user } = useGetMeQuery()
  const refreshToken = useSelector((state) => state.auth.refreshToken)
  const [logout] = useLogoutMutation()

  return (
    <>
      <nav>
        <NavLink to="/admin/orders">Замовлення</NavLink>
        {user?.role !== 'chef' && <> | <NavLink to="/admin/menu">Наявність страв</NavLink></>}
        {user?.role === 'admin' && <> | <NavLink to="/admin/users">Персонал</NavLink></>}
        {' '}<button onClick={() => logout(refreshToken)}>Вийти</button>
      </nav>
      <main>
        <Outlet />
      </main>
    </>
  )
}
