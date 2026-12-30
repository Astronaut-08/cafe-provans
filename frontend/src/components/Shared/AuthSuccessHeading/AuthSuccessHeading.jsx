import styles from './AuthSuccessHeading.module.css'

export default function AuthSuccessHeading({ title, children }) {
  return (
    <div className={styles.heading} role="status">
      <h1>{title}</h1>
      <p>{children}</p>
    </div>
  )
}
