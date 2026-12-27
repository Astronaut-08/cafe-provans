import { Field, Form, Formik } from 'formik'
import { useSelector } from 'react-redux'
import { Navigate, useLocation } from 'react-router-dom'
import { useLoginMutation } from '../features/auth/authApi'

export default function LoginPage() {
  const location = useLocation()
  const token = useSelector((state) => state.auth.accessToken)
  const [login, { error }] = useLoginMutation()

  if (token) return <Navigate to={location.state?.from ?? '/admin'} replace />

  return (
    // onSubmit повертає проміс, тож Formik сам скидає isSubmitting
    <Formik initialValues={{ login: '', password: '' }} onSubmit={(values) => login(values)}>
      {({ isSubmitting }) => (
        <Form>
          <Field name="login" placeholder="Логін" autoComplete="username" required />
          <Field name="password" type="password" placeholder="Пароль" autoComplete="current-password" required />
          <button type="submit" disabled={isSubmitting}>Увійти</button>
          {error && <p>{error.data?.error?.message ?? 'Сервер недоступний'}</p>}
        </Form>
      )}
    </Formik>
  )
}
