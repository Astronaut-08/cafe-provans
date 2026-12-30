import { Form, Formik } from 'formik'
import { useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import AuthDialogHeading from '../components/Shared/AuthDialogHeading/AuthDialogHeading'
import AuthNotice from '../components/Shared/AuthNotice/AuthNotice'
import NewPasswordField from '../components/Shared/NewPasswordField/NewPasswordField'
import PasswordField from '../components/Shared/PasswordField/PasswordField'
import { useChangePasswordMutation } from '../features/auth/authApi'
import { newPasswordError } from '../features/auth/validation'
import AuthLayout from '../layouts/AuthLayout'
import styles from './Auth.module.css'

const errorText = {
  invalid_current_password: ['current_password', 'Поточний пароль невірний'],
  same_password: ['new_password', 'Новий пароль має відрізнятися від поточного.'],
}

export default function ChangePasswordPage() {
  const navigate = useNavigate()
  const [changePassword, { error }] = useChangePasswordMutation()
  const rejected = useRef(null) // відповідь сервера про конкретні значення: { field, message, values }

  function validate(values) {
    const errors = {}
    if (!values.current_password) errors.current_password = 'Введіть поточний пароль'
    const password = newPasswordError(values.new_password)
    if (password) errors.new_password = password
    const last = rejected.current
    if (last && values[last.field] === last.value) errors[last.field] ??= last.message
    return errors
  }

  async function handleSubmit(values, { setFieldError }) {
    const result = await changePassword(values)
    if (result.data) return navigate('/admin', { replace: true })
    const known = errorText[result.error.data?.error?.code]
    if (known) {
      const [field, message] = known
      rejected.current = { field, message, value: values[field] }
      setFieldError(field, message)
    }
  }

  return (
    <AuthLayout>
      <Formik initialValues={{ current_password: '', new_password: '' }} validate={validate} onSubmit={handleSubmit}>
        {({ isSubmitting }) => (
          <Form className={styles.card} noValidate>
            <AuthDialogHeading title="Змініть пароль" subtitle="Щоб продовжити роботу в адмінпанелі, замініть тимчасовий пароль." />
            {error && !errorText[error.data?.error?.code] && (
              <AuthNotice tone="error">{error.data?.error?.message ?? 'Сервер недоступний'}</AuthNotice>
            )}
            <PasswordField label="Поточний пароль" name="current_password" placeholder="Введіть поточний пароль" autoComplete="current-password" />
            <NewPasswordField />
            <button type="submit" className="btn btn-primary" disabled={isSubmitting}>Зберегти новий пароль</button>
          </Form>
        )}
      </Formik>
    </AuthLayout>
  )
}
