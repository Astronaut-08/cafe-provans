import { useOutletContext } from 'react-router-dom'
import MenuEditor from './MenuEditor'
import StopList from './StopList'

// Адмін керує стравами, офіціант лише позначає, що є у його закладі
export default function AdminMenuPage() {
  const { user, venueId } = useOutletContext()
  return user.role === 'admin' ? <MenuEditor venueId={venueId} /> : <StopList venueId={venueId} />
}
