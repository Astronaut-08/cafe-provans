import styles from './SettingsField.module.css'

// Пункт «назва + пояснення» в картках налаштувань, які лише показують дані
export default function SettingsField({ title, children }) {
  return (
    <div className={styles.field}>
      <h3>{title}</h3>
      <div>{children}</div>
    </div>
  )
}
