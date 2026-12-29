import styles from './WaiterChatMark.module.css'

// Кругла позначка "AI" на кнопці чату
export default function WaiterChatMark() {
  return <span className={styles.mark} aria-hidden="true">AI</span>
}
