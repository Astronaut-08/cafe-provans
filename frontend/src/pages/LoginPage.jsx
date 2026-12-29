import { Form, Formik } from 'formik'
import { useState } from 'react'
import { useSelector } from 'react-redux'
import { Navigate, useLocation } from 'react-router-dom'
import AuthDialogHeading from '../components/Shared/AuthDialogHeading/AuthDialogHeading'
import AuthNotice from '../components/Shared/AuthNotice/AuthNotice'
import PasswordField from '../components/Shared/PasswordField/PasswordField'
import TextInput from '../components/Shared/TextInput/TextInput'
import { useLoginMutation } from '../features/auth/authApi'
import AuthLayout from '../layouts/AuthLayout'
import styles from './Auth.module.css'

const validate = ({ login, password }) => ({
  ...(!login.trim() && { login: 'Введіть логін' }),
  ...(!password && { password: 'Введіть пароль' }),
})

export default function LoginPage() {
  const location = useLocation()
  const token = useSelector((state) => state.auth.accessToken)
  const [login, { error }] = useLoginMutation()
  const [showHelp, setShowHelp] = useState(false)

  if (token) return <Navigate to={location.state?.from ?? '/admin'} replace />

  return (
    <AuthLayout>
      {/* onSubmit повертає проміс, тож Formik сам скидає isSubmitting */}
      <Formik initialValues={{ login: '', password: '' }} validate={validate} onSubmit={(values) => login(values)}>
        {({ isSubmitting }) => (
          <Form className={styles.card} noValidate>
            <AuthDialogHeading title="Вхід в адмінпанель" subtitle="Лише для працівників Provans." />
            {error && <AuthNotice tone="error">{error.data?.error?.message ?? 'Сервер недоступний'}</AuthNotice>}
            <TextInput label="Логін" name="login" placeholder="Введіть логін" autoComplete="username" />
            <PasswordField label="Пароль" name="password" placeholder="Введіть пароль" autoComplete="current-password" />
            <button type="button" className={styles.forgot} aria-expanded={showHelp} onClick={() => setShowHelp(!showHelp)}>
              Забули пароль?
            </button>
            {showHelp && (
              <AuthNotice>Зверніться до адміністратора закладу: він видасть тимчасовий пароль.</AuthNotice>
            )}
            <button type="submit" className="btn btn-primary" disabled={isSubmitting}>Увійти</button>
            <p className={styles.note}>Доступ надає адміністратор закладу.</p>
          </Form>
        )}
      </Formik>
    </AuthLayout>
  )
}
