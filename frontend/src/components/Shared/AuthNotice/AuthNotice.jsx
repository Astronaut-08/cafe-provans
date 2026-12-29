import styles from './AuthNotice.module.css'

export default function AuthNotice({ tone = 'info', children }) {
  return (
    <p className={`${styles.notice} ${styles[tone]}`} role={tone === 'error' ? 'alert' : 'status'}>
      {children}
    </p>
  )
}
