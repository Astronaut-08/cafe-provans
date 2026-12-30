import { Form, Formik } from 'formik'
import { useRef } from 'react'
import { useSelector } from 'react-redux'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import AuthDialogHeading from '../components/Shared/AuthDialogHeading/AuthDialogHeading'
import AuthNotice from '../components/Shared/AuthNotice/AuthNotice'
import AuthSuccessHeading from '../components/Shared/AuthSuccessHeading/AuthSuccessHeading'
import LoginField from '../components/Shared/LoginField/LoginField'
import NewPasswordField from '../components/Shared/NewPasswordField/NewPasswordField'
import VerificationCodeField from '../components/Shared/VerificationCodeField/VerificationCodeField'
import { useForgotPasswordMutation, useResetPasswordMutation } from '../features/auth/authApi'
import { newPasswordError } from '../features/auth/validation'
import AuthLayout from '../layouts/AuthLayout'
import styles from './Auth.module.css'

const errorText = (error) => error.data?.error?.message ?? 'Сервер недоступний'
const loginError = (login) => (login.trim() ? {} : { login: 'Введіть логін' })

function RequestStep({ login }) {
  const navigate = useNavigate()
  const [forgotPassword, { error }] = useForgotPasswordMutation()

  async function handleSubmit(values) {
    const result = await forgotPassword({ login: values.login.trim() })
    if (!result.error) navigate('.', { state: { step: 'code', login: values.login.trim() } })
  }

  return (
    <Formik initialValues={{ login }} validate={(values) => loginError(values.login)} onSubmit={handleSubmit}>
      {({ isSubmitting }) => (
        <Form className={`${styles.card} ${styles.compact}`} noValidate>
          <AuthDialogHeading title="Відновлення доступу" subtitle="Введіть логін, який вам надав адміністратор Provans." />
          {error && <AuthNotice tone="error">{errorText(error)}</AuthNotice>}
          <LoginField />
          <button type="submit" className="btn btn-primary" disabled={isSubmitting}>Запросити код</button>
          <Link to="/login" className={`btn ${styles.secondary}`}>Повернутися до входу</Link>
        </Form>
      )}
    </Formik>
  )
}

function CodeStep({ login }) {
  const navigate = useNavigate()
  const [resetPassword, { error }] = useResetPasswordMutation()
  const rejected = useRef(null) // "логін:код", який сервер уже відхилив
  const invalidCode = 'Код недійсний або строк його дії минув. Перевірте код або запросіть новий.'

  function validate(values) {
    const errors = loginError(values.login)
    if (!values.code) errors.code = 'Введіть код із листа'
    else if (values.code.length < 6) errors.code = 'Код складається з 6 цифр'
    else if (rejected.current === `${values.login.trim()}:${values.code}`) errors.code = invalidCode
    const password = newPasswordError(values.new_password)
    if (password) errors.new_password = password
    return errors
  }

  async function handleSubmit(values, { setFieldError }) {
    const body = { login: values.login.trim(), code: values.code, new_password: values.new_password }
    const result = await resetPassword(body)
    if (!result.error) {
      navigate('.', { replace: true, state: { step: 'done' } })
    } else if (result.error.data?.error?.code === 'invalid_otp') {
      rejected.current = `${body.login}:${body.code}`
      setFieldError('code', invalidCode)
    }
  }

  return (
    <Formik initialValues={{ login, code: '', new_password: '' }} validate={validate} onSubmit={handleSubmit}>
      {({ values, isSubmitting }) => (
        <Form className={`${styles.card} ${styles.compact} ${styles.wide}`} noValidate>
          <AuthDialogHeading title="Введіть код із листа" subtitle="Задайте новий пароль для входу в адмінпанель." />
          <AuthNotice>Якщо обліковий запис існує і має електронну пошту, код надіслано.</AuthNotice>
          {error && error.data?.error?.code !== 'invalid_otp' && <AuthNotice tone="error">{errorText(error)}</AuthNotice>}
          <LoginField />
          <VerificationCodeField />
          <NewPasswordField />
          <button type="submit" className="btn btn-primary" disabled={isSubmitting}>Оновити пароль</button>
          <Link to="." replace state={{ login: values.login }} className={styles.again}>Запросити новий код</Link>
        </Form>
      )}
    </Formik>
  )
}

export default function ForgotPasswordPage() {
  // Крок живе в history state: переживає перезавантаження, а логін не потрапляє в адресу
  const { state } = useLocation()
  const token = useSelector((s) => s.auth.accessToken)

  if (token) return <Navigate to="/admin" replace />

  return (
    <AuthLayout>
      {state?.step === 'done' ? (
        <div className={`${styles.card} ${styles.compact}`}>
          <AuthSuccessHeading title="Пароль оновлено">Тепер увійдіть до адмінпанелі з новим паролем.</AuthSuccessHeading>
          <Link to="/login" className="btn btn-primary">Повернутися до входу</Link>
        </div>
      ) : state?.step === 'code' ? (
        <CodeStep login={state.login} />
      ) : (
        <RequestStep login={state?.login ?? ''} />
      )}
    </AuthLayout>
  )
}
