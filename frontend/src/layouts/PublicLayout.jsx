import { Outlet } from 'react-router-dom'
import SiteHeader from '../components/Website/SiteHeader/SiteHeader'

export default function PublicLayout() {
  return (
    <>
      <SiteHeader />
      <main>
        <Outlet />
      </main>
    </>
  )
}