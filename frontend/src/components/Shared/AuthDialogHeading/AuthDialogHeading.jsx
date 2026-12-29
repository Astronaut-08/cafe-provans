import styles from './AuthDialogHeading.module.css'

export default function AuthDialogHeading({ title, subtitle }) {
  return (
    <div className={styles.heading}>
      <h1>{title}</h1>
      {subtitle && <p>{subtitle}</p>}
    </div>
  )
}
