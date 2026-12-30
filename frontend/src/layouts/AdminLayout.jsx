import { useState } from 'react'
import { useSelector } from 'react-redux'
import { Outlet, ScrollRestoration } from 'react-router-dom'
import AdminSidebar from '../components/Admin/AdminSidebar/AdminSidebar'
import AdminTopBar from '../components/Admin/AdminTopBar/AdminTopBar'
import KitchenSidebar from '../components/Admin/KitchenSidebar/KitchenSidebar'
import VenueContext from '../components/Admin/VenueContext/VenueContext'
import { useGetMeQuery, useLogoutMutation } from '../features/auth/authApi'
import { useGetLocationsQuery } from '../features/menu/menuApi'
import { useGetOrdersQuery } from '../features/orders/ordersApi'
import styles from './AdminLayout.module.css'

export default function AdminLayout() {
  // RequireAuth пускає сюди лише з уже завантаженим профілем
  const { data: user } = useGetMeQuery()
  const refreshToken = useSelector((state) => state.auth.refreshToken)
  const [logout] = useLogoutMutation()
  const { data: locations = [] } = useGetLocationsQuery()
  const [chosenId, setChosenId] = useState(null) // вибір адміна; null = усі заклади

  const isAdmin = user.role === 'admin'
  const venueId = isAdmin ? chosenId : user.location_id
  const { data: newOrders = [] } = useGetOrdersQuery(
    { locationId: venueId, status: 'new' },
    { pollingInterval: 15000, skipPollingIfUnfocused: true },
  )

  const isChef = user.role === 'chef'
  const Sidebar = isChef ? KitchenSidebar : AdminSidebar

  return (
    <div className={styles.layout}>
      <Sidebar
        user={user}
        newOrders={newOrders.length}
        onLogout={() => logout(refreshToken)}
        venue={
          <VenueContext locations={locations} venueId={venueId} canChoose={isAdmin} onChange={setChosenId} />
        }
      />
      <div className={styles.content}>
        <AdminTopBar minimal={isChef} />
        <main className={styles.main}>
          <Outlet context={{ user, venueId, locations }} />
        </main>
      </div>
      <ScrollRestoration />
    </div>
  )
}
