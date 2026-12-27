import { ErrorMessage, Field, Form, Formik } from 'formik'
import { useNavigate } from 'react-router-dom'
import { useChangePasswordMutation } from '../features/auth/authApi'

// Ті самі вимоги, що й NewPassword на бекенді
function validate({ new_password }) {
  if (new_password.length < 8) return { new_password: 'Щонайменше 8 символів' }
  if (!new_password.trim()) return { new_password: 'Пароль не може складатися лише з пробілів' }
  return {}
}

export default function ChangePasswordPage() {
  const navigate = useNavigate()
  const [changePassword, { error }] = useChangePasswordMutation()

  async function handleSubmit(values) {
    const result = await changePassword(values)
    if (result.data) navigate('/admin', { replace: true })
  }

  return (
    <Formik
      initialValues={{ current_password: '', new_password: '' }}
      validate={validate}
      onSubmit={handleSubmit}
    >
      {({ isSubmitting }) => (
        <Form>
          <Field name="current_password" type="password" placeholder="Поточний пароль" required />
          <Field name="new_password" type="password" placeholder="Новий пароль" />
          <ErrorMessage name="new_password" component="p" />
          <button type="submit" disabled={isSubmitting}>Змінити пароль</button>
          {error && <p>{error.data?.error?.message ?? 'Сервер недоступний'}</p>}
        </Form>
      )}
    </Formik>
  )
}
