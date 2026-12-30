import styles from './AdminChatMessage.module.css'

export default function AdminChatMessage({ author, isGuest, children }) {
  return (
    <div className={`${styles.message} ${isGuest ? styles.guest : ''}`}>
      <p className={styles.author}>{author}</p>
      <p>{children}</p>
    </div>
  )
}
