import { useField } from 'formik'
import styles from './TextInput.module.css'

// Підпис + поле + помилка для форм персоналу (Formik за name). trailing — кнопка всередині поля
export default function TextInput({ label, as: Control = 'input', trailing, children, hint, className = '', ...props }) {
  const [field, meta] = useField(props.name)
  const error = meta.touched && meta.error
  const id = `field-${props.name}`

  return (
    <div className={`${styles.field} ${className}`}>
      <label htmlFor={id}>{label}</label>
      <div className={styles.wrap}>
        <Control
          id={id}
          className={trailing ? styles.withTrailing : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          {...field}
          {...props}
        >
          {children}
        </Control>
        {trailing}
      </div>
      {error ? <p id={`${id}-error`} className={styles.error}>{error}</p> : hint && <p className={styles.hint}>{hint}</p>}
    </div>
  )
}
