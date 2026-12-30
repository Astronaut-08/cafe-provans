import { Form, Formik } from 'formik'
import { useNavigate } from 'react-router-dom'
import AuthDialogHeading from '../components/Shared/AuthDialogHeading/AuthDialogHeading'
import AuthNotice from '../components/Shared/AuthNotice/AuthNotice'
import PasswordField from '../components/Shared/PasswordField/PasswordField'
import { useChangePasswordMutation } from '../features/auth/authApi'
import AuthLayout from '../layouts/AuthLayout'
import styles from './Auth.module.css'

// Ті самі вимоги, що й NewPassword на бекенді
function validate({ current_password, new_password }) {
  const errors = {}
  if (!current_password) errors.current_password = 'Введіть поточний пароль'
  if (new_password.length < 8) errors.new_password = 'Щонайменше 8 символів'
  else if (new_password.length > 128) errors.new_password = 'Щонайбільше 128 символів'
  else if (!new_password.trim()) errors.new_password = 'Пароль не може складатися лише з пробілів'
  return errors
}

export default function ChangePasswordPage() {
  const navigate = useNavigate()
  const [changePassword, { error }] = useChangePasswordMutation()

  async function handleSubmit(values) {
    const result = await changePassword(values)
    if (result.data) navigate('/admin', { replace: true })
  }

  return (
    <AuthLayout>
      <Formik initialValues={{ current_password: '', new_password: '' }} validate={validate} onSubmit={handleSubmit}>
        {({ isSubmitting }) => (
          <Form className={styles.card} noValidate>
            <AuthDialogHeading title="Змініть пароль" subtitle="Щоб продовжити роботу в адмінпанелі, замініть тимчасовий пароль." />
            {error && <AuthNotice tone="error">{error.data?.error?.message ?? 'Сервер недоступний'}</AuthNotice>}
            <PasswordField label="Поточний пароль" name="current_password" placeholder="Введіть поточний пароль" autoComplete="current-password" />
            <PasswordField
              label="Новий пароль"
              name="new_password"
              placeholder="Введіть новий пароль"
              hint="Від 8 до 128 символів."
              maxLength={128}
              autoComplete="new-password"
            />
            <button type="submit" className="btn btn-primary" disabled={isSubmitting}>Зберегти новий пароль</button>
          </Form>
        )}
      </Formik>
    </AuthLayout>
  )
}
