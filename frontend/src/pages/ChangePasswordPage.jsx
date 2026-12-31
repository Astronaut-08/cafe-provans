import { Form, Formik } from 'formik'
import { useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import AuthDialogHeading from '../components/Shared/AuthDialogHeading/AuthDialogHeading'
import AuthNotice from '../components/Shared/AuthNotice/AuthNotice'
import NewPasswordField from '../components/Shared/NewPasswordField/NewPasswordField'
import PasswordField from '../components/Shared/PasswordField/PasswordField'
import { useChangePasswordMutation, useGetMeQuery, useLogoutMutation } from '../features/auth/authApi'
import { forgetTemporaryPassword, readTemporaryPassword } from '../features/auth/temporaryPassword'
import { newPasswordError } from '../features/auth/validation'
import AuthLayout from '../layouts/AuthLayout'
import styles from './Auth.module.css'

const samePassword = (forced) => `Новий пароль має відрізнятися від ${forced ? 'тимчасового' : 'поточного'}.`

// Помилки сервера, які стосуються конкретного поля
const serverErrors = {
  invalid_current_password: (user) => [
    'current_password',
    user.must_change_password
      ? `Це не той пароль, з яким ви увійшли як «${user.login}». Введіть тимчасовий пароль, виданий адміністратором.`
      : `Це не поточний пароль облікового запису «${user.login}».`,
  ],
  same_password: (user) => ['new_password', samePassword(user.must_change_password)],
}

export default function ChangePasswordPage() {
  const navigate = useNavigate()
  const [changePassword, { error }] = useChangePasswordMutation()
  const [logout, { isLoading: isLeaving }] = useLogoutMutation()
  const refreshToken = useSelector((state) => state.auth.refreshToken)
  const { data: user } = useGetMeQuery() // вже завантажений: сторінка відкривається лише через RequireAuth
  const [forced] = useState(user.must_change_password)
  // Відомий одразу після входу. Після перезавантаження сторінки його немає, тоді просимо ввести
  const [temporary, setTemporary] = useState(() => (forced ? readTemporaryPassword(user.id) : null))
  const rejected = useRef(null) // відповідь сервера про конкретні значення: { field, message, values }

  function validate(values) {
    const errors = {}
    if (!values.current_password) errors.current_password = 'Введіть поточний пароль'
    const password = newPasswordError(values.new_password)
    if (password) errors.new_password = password
    // Це видно ще до відправки: інакше сервер спершу відхилить поточний і про новий нічого не скаже
    else if (values.new_password === values.current_password) errors.new_password = samePassword(forced)
    const last = rejected.current
    if (last && values[last.field] === last.value) errors[last.field] ??= last.message
    return errors
  }

  async function handleSubmit(values, { setFieldError }) {
    const result = await changePassword(values)
    if (result.data) return navigate('/admin', { replace: true })
    const known = serverErrors[result.error.data?.error?.code]
    if (known) {
      const [field, message] = known(user)
      if (field === 'current_password') {
        forgetTemporaryPassword()
        setTemporary(null) // збережений не підійшов: показуємо поле
      }
      rejected.current = { field, message, value: values[field] }
      setFieldError(field, message)
    }
  }

  return (
    <AuthLayout>
      <Formik initialValues={{ current_password: temporary ?? '', new_password: '' }} validate={validate} onSubmit={handleSubmit}>
        {({ isSubmitting }) => (
          <Form className={styles.card} noValidate>
            <AuthDialogHeading
              title="Змініть пароль"
              subtitle={
                forced
                  ? `Ви увійшли як «${user.login}». Придумайте власний пароль замість тимчасового.`
                  : `Новий пароль для облікового запису «${user.login}».`
              }
            />
            {error && !serverErrors[error.data?.error?.code] && (
              <AuthNotice tone="error">{error.data?.error?.message ?? 'Сервер недоступний'}</AuthNotice>
            )}
            {/* щоб менеджер паролів зберіг новий пароль саме для цього логіна */}
            <input type="text" autoComplete="username" value={user.login} readOnly hidden />
            {temporary === null && (
              <PasswordField
                name="current_password"
                label={forced ? 'Тимчасовий пароль' : 'Поточний пароль'}
                placeholder={forced ? 'Той, з яким ви щойно увійшли' : 'Введіть поточний пароль'}
                // не current-password для тимчасового: браузер підставляє туди чужий збережений пароль
                autoComplete={forced ? 'new-password' : 'current-password'}
              />
            )}
            <NewPasswordField hint={forced ? 'Від 8 до 128 символів, не такий, як тимчасовий.' : 'Від 8 до 128 символів.'} />
            <button type="submit" className="btn btn-primary" disabled={isSubmitting}>Зберегти новий пароль</button>
            {/* Без виходу той, хто не пам'ятає тимчасовий пароль, застряг би на цій сторінці */}
            <button type="button" className={styles.leave} disabled={isLeaving} onClick={() => logout(refreshToken)}>
              Увійти під іншим обліковим записом
            </button>
          </Form>
        )}
      </Formik>
    </AuthLayout>
  )
}
