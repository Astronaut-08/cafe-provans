import { useField } from 'formik'
import styles from './CheckoutField.module.css'

// Підпис + поле + помилка, під'єднані до Formik за name. as="select" | "textarea" за потреби
export default function CheckoutField({ label, as: Control = 'input', className = '', children, ...props }) {
  const [field, meta] = useField(props.name)
  const error = meta.touched && meta.error
  const id = `checkout-${props.name}`

  return (
    <div className={`${styles.field} ${className}`}>
      <label htmlFor={id}>{label}</label>
      <Control
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        {...field}
        {...props}
      >
        {children}
      </Control>
      {error && <p id={`${id}-error`} className={styles.error}>{error}</p>}
    </div>
  )
}
