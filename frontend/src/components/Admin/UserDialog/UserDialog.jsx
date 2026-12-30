import { Form, Formik } from 'formik'
import { isPhone } from '../../../features/checkout/validation'
import { ROLES, useCreateUserMutation, useUpdateUserMutation } from '../../../features/users/usersApi'
import Dialog from '../../Shared/Dialog/Dialog'
import TextInput from '../../Shared/TextInput/TextInput'
import styles from './UserDialog.module.css'

// Без схожих символів (0/O, 1/l), бо пароль диктують чи переписують від руки
const ALPHABET = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789'
const randomPassword = () =>
  Array.from(crypto.getRandomValues(new Uint32Array(12)), (n) => ALPHABET[n % ALPHABET.length]).join('')

function validate(v, isNew) {
  const errors = {}
  if (!v.full_name.trim()) errors.full_name = 'Вкажіть ім’я'
  if (v.phone.trim() && !isPhone(v.phone)) errors.phone = 'Наприклад +380 67 123 45 67'
  if (v.role === 'admin' && !v.email.trim()) errors.email = 'Адміністратору потрібен email для відновлення пароля'
  if (v.role !== 'admin' && !v.location_id) errors.location_id = 'Оберіть заклад'
  if (isNew) {
    if (!/^\S{3,50}$/.test(v.login.trim())) errors.login = 'Від 3 до 50 символів без пробілів'
    if (v.password.length < 8) errors.password = 'Щонайменше 8 символів'
  }
  return errors
}

export default function UserDialog({ user, locations, onClose }) {
  const [createUser, created] = useCreateUserMutation()
  const [updateUser, updated] = useUpdateUserMutation()
  const error = created.error ?? updated.error
  const title = user ? 'Редагувати працівника' : 'Новий працівник'

  const submit = async (v) => {
    const body = {
      full_name: v.full_name.trim(),
      role: v.role,
      location_id: v.location_id ? Number(v.location_id) : null,
      phone: v.phone.trim() || null,
      email: v.email.trim() || null,
    }
    const result = user
      ? await updateUser({ id: user.id, ...body })
      : await createUser({ ...body, login: v.login.trim(), password: v.password })
    if (!result.error) onClose()
  }

  return (
    <Dialog label={title} onClose={onClose}>
      <h2>{title}</h2>
      <Formik
        initialValues={{
          full_name: user?.full_name ?? '', login: user?.login ?? '', password: '', role: user?.role ?? 'waiter',
          location_id: String(user?.location_id ?? (locations.length === 1 ? locations[0].id : '')),
          phone: user?.phone ?? '', email: user?.email ?? '',
        }}
        validate={(v) => validate(v, !user)}
        onSubmit={submit}
      >
        {({ isSubmitting, setFieldValue }) => (
          <Form className={styles.form} noValidate>
            <TextInput name="full_name" label="Ім’я" maxLength={70} />
            {!user && <TextInput name="login" label="Логін" maxLength={50} autoComplete="off" />}
            <TextInput name="role" label="Роль" as="select">
              {Object.entries(ROLES).map(([value, role]) => <option key={value} value={value}>{role.name}</option>)}
            </TextInput>
            <TextInput name="location_id" label="Заклад" as="select">
              <option value="">Без закладу</option>
              {locations.map((l) => <option key={l.id} value={l.id}>{l.name}{l.city && ` · ${l.city}`}</option>)}
            </TextInput>
            <TextInput name="phone" label="Телефон" type="tel" maxLength={20} />
            <TextInput name="email" label="Email" type="email" maxLength={254} />
            {!user && (
              <>
                <TextInput
                  name="password"
                  label="Тимчасовий пароль"
                  maxLength={128}
                  autoComplete="off"
                  hint="Працівник замінить його при першому вході. Запишіть, поки вікно відкрите."
                />
                <button type="button" className={styles.generate} onClick={() => setFieldValue('password', randomPassword())}>
                  Згенерувати пароль
                </button>
              </>
            )}
            {error && <p className={styles.error} role="alert">{error.data?.error?.message ?? 'Не вдалося зберегти'}</p>}
            <div className={styles.actions}>
              <button type="button" className="btn btn-outline" onClick={onClose}>Назад</button>
              <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                {user ? 'Зберегти' : 'Додати'}
              </button>
            </div>
          </Form>
        )}
      </Formik>
    </Dialog>
  )
}
