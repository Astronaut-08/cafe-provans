import Icon from '../../Shared/Icon/Icon'
import styles from './AdminSearch.module.css'

export default function AdminSearch({ label, className = '', ...props }) {
  return (
    <label className={`${styles.search} ${className}`}>
      <Icon name="search" size={16} />
      <input type="search" name="search" aria-label={label} placeholder={label} {...props} />
    </label>
  )
}
