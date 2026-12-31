import { Form, Formik } from 'formik'
import { useSelector } from 'react-redux'
import { Link, Navigate, useLocation } from 'react-router-dom'
import AuthDialogHeading from '../components/Shared/AuthDialogHeading/AuthDialogHeading'
import AuthNotice from '../components/Shared/AuthNotice/AuthNotice'
import LoginField from '../components/Shared/LoginField/LoginField'
import PasswordField from '../components/Shared/PasswordField/PasswordField'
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

  // Після виходу зі зміни пароля не повертаємо туди ж: /admin сам відправить, якщо пароль тимчасовий
  const from = location.state?.from
  if (token) return <Navigate to={from && from !== '/change-password' ? from : '/admin'} replace />

  return (
    <AuthLayout>
      {/* onSubmit повертає проміс, тож Formik сам скидає isSubmitting */}
      <Formik initialValues={{ login: '', password: '' }} validate={validate} onSubmit={(values) => login(values)}>
        {({ values, isSubmitting }) => (
          <Form className={styles.card} noValidate>
            <AuthDialogHeading title="Вхід в адмінпанель" subtitle="Лише для працівників Provans." />
            {error && (
              <AuthNotice tone="error">
                {error.data?.error?.code === 'invalid_credentials'
                  ? 'Неправильний логін або пароль. Перевірте дані та спробуйте ще раз.'
                  : (error.data?.error?.message ?? 'Сервер недоступний')}
              </AuthNotice>
            )}
            <LoginField />
            <PasswordField label="Пароль" name="password" placeholder="Введіть пароль" autoComplete="current-password" />
            <Link to="/forgot-password" state={{ login: values.login }} className={styles.forgot}>Забули пароль?</Link>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting}>Увійти</button>
            {!error && <p className={styles.note}>Доступ надає адміністратор закладу.</p>}
          </Form>
        )}
      </Formik>
    </AuthLayout>
  )
}
