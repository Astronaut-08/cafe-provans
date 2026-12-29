import Icon from '../Icon/Icon'
import styles from './PasswordVisibility.module.css'

// Кнопка-око всередині поля пароля
export default function PasswordVisibility({ isVisible, onToggle }) {
  return (
    <button
      type="button"
      className={styles.button}
      aria-label={isVisible ? 'Сховати пароль' : 'Показати пароль'}
      aria-pressed={isVisible}
      onClick={onToggle}
    >
      <Icon name={isVisible ? 'eye-off' : 'eye'} />
    </button>
  )
}
