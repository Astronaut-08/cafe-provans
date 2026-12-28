import { Outlet, ScrollRestoration } from 'react-router-dom'
import CitySelectorBar from '../components/Website/CitySelectorBar/CitySelectorBar'
import MobileCartBar from '../components/Website/MobileCartBar/MobileCartBar'
import SiteFooter from '../components/Website/SiteFooter/SiteFooter'
import SiteHeader from '../components/Website/SiteHeader/SiteHeader'
import WaiterWidget from '../components/Website/WaiterWidget/WaiterWidget'
import styles from './PublicLayout.module.css'

export default function PublicLayout() {
  return (
    <>
      <SiteHeader />
      <CitySelectorBar />
      <main className={styles.main}>
        <Outlet />
      </main>
      <SiteFooter />
      <WaiterWidget />
      <MobileCartBar />
      <ScrollRestoration />
    </>
  )
}
