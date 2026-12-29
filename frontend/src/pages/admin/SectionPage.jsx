import { Link } from 'react-router-dom'
import shared from './admin.module.css'

// Розділи, для яких ще немає макетів і API на бекенді
export default function SectionPage({ title, text, link }) {
  return (
    <div className={shared.head}>
      <div>
        <h1>{title}</h1>
        <p>{text}</p>
        {link && <p><Link to={link.to}>{link.label} →</Link></p>}
      </div>
    </div>
  )
}
