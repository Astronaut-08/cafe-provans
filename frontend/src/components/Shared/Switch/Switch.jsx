import styles from './Switch.module.css'

export default function Switch({ label, hint, ...props }) {
  return (
    <label className={styles.switch}>
      <span>
        <strong>{label}</strong>
        {hint && <small>{hint}</small>}
      </span>
      <input type="checkbox" role="switch" {...props} />
    </label>
  )
}
