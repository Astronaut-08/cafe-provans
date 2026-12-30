import { useField } from 'formik'
import TextInput from '../TextInput/TextInput'
import styles from './VerificationCodeField.module.css'

export default function VerificationCodeField() {
  const [, , helpers] = useField('code')

  return (
    <TextInput
      name="code"
      label="Код з електронної пошти"
      placeholder="Введіть 6 цифр"
      hint="Рівно 6 цифр."
      inputMode="numeric"
      autoComplete="one-time-code"
      className={styles.code}
      // з листа часто копіюють із пробілами, тож лишаємо тільки цифри
      onChange={(e) => helpers.setValue(e.target.value.replace(/\D/g, '').slice(0, 6))}
    />
  )
}
