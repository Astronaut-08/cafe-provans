import { useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import UserDialog from '../../components/Admin/UserDialog/UserDialog'
import Dialog from '../../components/Shared/Dialog/Dialog'
import StatusBadge from '../../components/Shared/StatusBadge/StatusBadge'
import { useGetAdminLocationsQuery } from '../../features/dishes/dishesApi'
import {
  ROLES,
  useGetUsersQuery,
  useResetUserPasswordMutation,
  useUpdateUserMutation,
} from '../../features/users/usersApi'
import shared from './admin.module.css'
import styles from './UsersPage.module.css'

// Тимчасовий пароль бекенд віддає один раз, тому показуємо його у вікні, доки не закриють
function ResetDialog({ user, onClose }) {
  const [reset, { data, error, isLoading }] = useResetUserPasswordMutation()

  return (
    <Dialog label="Скидання пароля" onClose={onClose}>
      <h2>Скинути пароль?</h2>
      {data ? (
        <>
          <p>Тимчасовий пароль для {user.full_name}. Він показується лише зараз:</p>
          <p className={styles.password}>{data.temporary_password}</p>
          <button type="button" className="btn btn-primary" onClick={onClose}>Готово</button>
        </>
      ) : (
        <>
          <p>{user.full_name} вийде з усіх пристроїв і при наступному вході змінить тимчасовий пароль.</p>
          {error && <p className={styles.error} role="alert">{error.data?.error?.message ?? 'Не вдалося скинути'}</p>}
          <div className={styles.dialogActions}>
            <button type="button" className="btn btn-outline" onClick={onClose}>Назад</button>
            <button type="button" className="btn btn-primary" disabled={isLoading} onClick={() => reset(user.id)}>
              Скинути пароль
            </button>
          </div>
        </>
      )}
    </Dialog>
  )
}

export default function UsersPage() {
  const { user: me } = useOutletContext()
  const { data: users, isError } = useGetUsersQuery()
  const { data: locations = [] } = useGetAdminLocationsQuery()
  const [updateUser, { error }] = useUpdateUserMutation()
  const [editing, setEditing] = useState(null) // null | 'new' | працівник
  const [resetting, setResetting] = useState(null)

  const toggle = (user) => {
    if (user.is_active && !window.confirm(`Деактивувати ${user.full_name}? Доступ зникне одразу.`)) return
    updateUser({ id: user.id, is_active: !user.is_active })
  }

  return (
    <>
      <div className={shared.head}>
        <div>
          <h1>Працівники</h1>
          <p><Link to="/admin/settings" className={styles.back}>← До налаштувань</Link></p>
        </div>
        <button type="button" className={`btn btn-primary ${shared.button}`} onClick={() => setEditing('new')}>
          Додати працівника
        </button>
      </div>

      {isError && <p className={shared.status}>Не вдалося завантажити список.</p>}
      {!users && !isError && <p className={shared.status}>Завантаження…</p>}
      {error && <p className={styles.error} role="alert">{error.data?.error?.message ?? 'Не вдалося зберегти'}</p>}

      {users && (
        <ul className={styles.list}>
          {users.map((user) => {
            const venue = locations.find((l) => l.id === user.location_id)
            return (
              <li key={user.id} aria-label={user.full_name}>
                <div className={styles.who}>
                  <strong>{user.full_name}</strong>
                  <small>{[user.login, user.phone, user.email].filter(Boolean).join(' · ')}</small>
                </div>
                <span>{ROLES[user.role].name}<small>{venue?.city ?? venue?.name ?? 'Усі заклади'}</small></span>
                <StatusBadge tone={!user.is_active ? 'neutral' : user.must_change_password ? 'warning' : 'success'}>
                  {!user.is_active ? 'Вимкнений' : user.must_change_password ? 'Тимчасовий пароль' : 'Активний'}
                </StatusBadge>
                <div className={styles.actions}>
                  <button type="button" onClick={() => setEditing(user)}>Редагувати</button>
                  {user.id !== me.id && (
                    <>
                      <button type="button" onClick={() => setResetting(user)}>Скинути пароль</button>
                      <button type="button" onClick={() => toggle(user)}>{user.is_active ? 'Деактивувати' : 'Увімкнути'}</button>
                    </>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {editing && (
        <UserDialog user={editing === 'new' ? null : editing} locations={locations} onClose={() => setEditing(null)} />
      )}
      {resetting && <ResetDialog user={resetting} onClose={() => setResetting(null)} />}
    </>
  )
}
