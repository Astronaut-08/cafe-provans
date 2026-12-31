import { Field, Form, Formik, useFormikContext } from 'formik'
import { useEffect, useRef, useState } from 'react'
import { Link, useOutletContext, useSearchParams } from 'react-router-dom'
import SettingsField from '../../components/Admin/SettingsField/SettingsField'
import UserDialog from '../../components/Admin/UserDialog/UserDialog'
import FilePreview from '../../components/Shared/FilePreview/FilePreview'
import Icon from '../../components/Shared/Icon/Icon'
import StatusBadge from '../../components/Shared/StatusBadge/StatusBadge'
import Switch from '../../components/Shared/Switch/Switch'
import TextInput from '../../components/Shared/TextInput/TextInput'
import UnsavedGuard from '../../components/Shared/UnsavedGuard/UnsavedGuard'
import { useGetDeliveryQuery } from '../../features/delivery/deliveryApi'
import { mapSrc } from '../../features/delivery/mapUrl'
import { useGetAdminLocationsQuery } from '../../features/dishes/dishesApi'
import { ROLES, useGetUsersQuery } from '../../features/users/usersApi'
import {
  useCreateLocationMutation,
  useUpdateLocationMutation,
  useUploadLocationImageMutation,
} from '../../features/venue/venueApi'
import { formatPrice } from '../../utils/format'
import { PHOTO_TYPES, photoError } from '../../utils/photo'
import shared from './admin.module.css'
import styles from './SettingsPage.module.css'

const TEXT_FIELDS = ['city', 'phone', 'instagram', 'address', 'delivery_map_url']

const toValues = (location) => ({
  name: location?.name ?? 'Provans',
  ...Object.fromEntries(TEXT_FIELDS.map((key) => [key, location?.[key] ?? ''])),
  timezone: location?.timezone ?? 'Europe/Kyiv',
  opening_time: location?.opening_time?.slice(0, 5) ?? '',
  closing_time: location?.closing_time?.slice(0, 5) ?? '',
  is_active: location?.is_active ?? true,
  photo: null,
})

const toPayload = (v) => ({
  name: v.name.trim(),
  ...Object.fromEntries(TEXT_FIELDS.map((key) => [key, v[key].trim() || null])),
  delivery_map_url: mapSrc(v.delivery_map_url) || null,
  timezone: v.timezone.trim(),
  opening_time: v.opening_time || null,
  closing_time: v.closing_time || null,
  is_active: v.is_active,
})

function validate(v) {
  const errors = {}
  if (!v.name.trim()) errors.name = 'Вкажіть назву'
  if (!v.timezone.trim()) errors.timezone = 'Вкажіть часовий пояс'
  const map = mapSrc(v.delivery_map_url)
  if (map && !map.startsWith('https://')) errors.delivery_map_url = 'Вставте посилання https://… або код <iframe> з Google My Maps'
  else if (map.length > 500) errors.delivery_map_url = 'Посилання задовге'
  const photo = photoError(v.photo)
  if (photo) errors.photo = photo
  return errors
}

const messageOf = (error) => error.data?.error?.details?.[0]?.message ?? error.data?.error?.message ?? 'Не вдалося зберегти'

function SaveBar({ isNew }) {
  const { dirty, isSubmitting } = useFormikContext()

  return (
    <div className={shared.actions}>
      <StatusBadge tone={dirty ? 'warning' : 'neutral'}>{dirty ? 'Незбережені зміни' : isNew ? 'Новий заклад' : 'Усі зміни збережено'}</StatusBadge>
      <button type="submit" form="venue-form" className={`btn btn-primary ${shared.button}`} disabled={isSubmitting || (!isNew && !dirty)}>
        {isNew ? 'Створити заклад' : 'Зберегти зміни'}
      </button>
    </div>
  )
}

function VenuePhoto({ current }) {
  const { values, errors, setFieldValue } = useFormikContext()

  return (
    <div className={styles.photo}>
      {(values.photo || current) && (
        <div className={styles.media}>
          {values.photo ? <FilePreview file={values.photo} alt="Нове фото закладу" /> : <img src={current} alt="Фото закладу" />}
        </div>
      )}
      <div className={styles.photoText}>
        <h3>Фото закладу</h3>
        <p className={errors.photo ? styles.error : undefined}>
          {errors.photo ?? 'JPEG, PNG або WebP · до 5 МБ. Нове фото замінює попереднє.'}
        </p>
      </div>
      <label className={`btn btn-outline ${styles.upload}`}>
        <Icon name="image" size={16} /> Завантажити фото
        <input
          type="file"
          accept={PHOTO_TYPES.join(',')}
          onChange={(e) => {
            setFieldValue('photo', e.target.files[0] ?? null)
            e.target.value = ''
          }}
        />
      </label>
    </div>
  )
}

function DeliveryCard({ location }) {
  const { currentData: delivery } = useGetDeliveryQuery(location?.id, { skip: !location?.is_active })

  return (
    <section className={styles.card}>
      <div className={styles.cardHead}>
        <h2>Доставка та самовивіз</h2>
        <span>Лише перегляд</span>
      </div>
      <SettingsField title="Вартість доставки">
        {delivery?.delivery_price > 0 ? formatPrice(delivery.delivery_price) : 'Безкоштовна. Умова — мінімальна сума замовлення в зоні.'}
      </SettingsField>
      <SettingsField title="Зони та покриття">
        {delivery?.zones.length > 0 ? (
          <ul className={styles.zones}>
            {delivery.zones.map((zone) => (
              <li key={zone.code}>
                <strong>{zone.name} · від {formatPrice(zone.min_order_amount)}</strong>
                <span>
                  {zone.areas.length > 0
                    ? zone.areas.map((a) => (a.street ? `${a.city}, ${a.street}` : a.city)).join('; ')
                    : 'Адреси ще не внесені'}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          'Зони ще не внесені: доступний лише самовивіз.'
        )}
      </SettingsField>
      <p className={shared.info}>
        <Icon name="info" size={16} />
        Адресу перевіряють за містом і вулицею. Якщо вона поза зонами, доступний лише самовивіз.
      </p>
    </section>
  )
}

function TeamCard({ locations }) {
  const { data: users } = useGetUsersQuery()
  const [isAdding, setAdding] = useState(false)

  return (
    <section className={styles.card}>
      <div className={styles.cardHead}>
        <h2>Команда та ролі</h2>
        <span>3 ролі</span>
      </div>
      <table className={styles.roles}>
        <thead>
          <tr><th>Роль</th><th>Права доступу</th></tr>
        </thead>
        <tbody>
          {Object.values(ROLES).map((role) => (
            <tr key={role.name}><th scope="row">{role.name}</th><td>{role.rights}</td></tr>
          ))}
        </tbody>
      </table>
      <div className={styles.teamActions}>
        <button type="button" className="btn btn-outline" onClick={() => setAdding(true)}>
          <Icon name="user-plus" size={16} /> Додати працівника
        </button>
        <Link to="/admin/users">Усі працівники{users && ` · ${users.length}`} →</Link>
      </div>
      <p className={styles.small}>Профіль працівника: логін, ім’я, роль, заклад, email і телефон. Доступ можна деактивувати.</p>
      <p className={styles.small}>
        Після скидання пароля активні сеанси завершуються. Тимчасовий пароль показується один раз; працівник змінює
        його при першому вході.
      </p>
      {isAdding && <UserDialog locations={locations} onClose={() => setAdding(false)} />}
    </section>
  )
}

export default function SettingsPage() {
  const { venueId } = useOutletContext()
  const [params, setParams] = useSearchParams()
  const { data: locations } = useGetAdminLocationsQuery()
  const [createLocation] = useCreateLocationMutation()
  const [updateLocation] = useUpdateLocationMutation()
  const [uploadImage] = useUploadLocationImageMutation()
  const [error, setError] = useState(null)
  const skipGuard = useRef(false)
  const saved = useRef(null) // останні збережені значення цієї форми, щоб слати лише зміни

  const selected = params.get('venue') // id, "new" або null
  const fallbackId = venueId ?? locations?.[0]?.id
  // Заклад фіксуємо в адресі, щоб перемикач зліва не підмінив форму посеред редагування
  useEffect(() => {
    if (!selected && fallbackId) setParams({ venue: fallbackId }, { replace: true })
  }, [selected, fallbackId, setParams])

  useEffect(() => {
    saved.current = null
  }, [selected])

  if (!locations) return <p className={shared.status}>Завантаження…</p>

  const location = locations.find((l) => String(l.id) === selected)
  const isNew = selected === 'new' || locations.length === 0
  if (!location && !isNew) return <p className={shared.status}>Завантаження…</p>

  const submit = async (values, { resetForm }) => {
    setError(null)
    try {
      let id = location?.id
      if (isNew) {
        id = (await createLocation(toPayload(values)).unwrap()).id
      } else {
        const before = toPayload(saved.current ?? toValues(location))
        const changes = Object.fromEntries(Object.entries(toPayload(values)).filter(([key, value]) => value !== before[key]))
        if (Object.keys(changes).length > 0) await updateLocation({ id, ...changes }).unwrap()
      }
      if (values.photo) {
        const upload = await uploadImage({ id, file: values.photo })
        if (upload.error) setError(`Дані збережено, але фото не завантажилось: ${messageOf(upload.error)}`)
      }
      saved.current = { ...values, photo: null }
      resetForm({ values: saved.current })
      if (isNew) {
        skipGuard.current = true
        await setParams({ venue: id }, { replace: true })
        skipGuard.current = false
      }
    } catch (e) {
      setError(messageOf(e))
    }
  }

  return (
    <Formik
      key={selected}
      initialValues={toValues(location)}
      validate={validate}
      onSubmit={submit}
    >
      <>
        <UnsavedGuard skip={skipGuard} />
        <div className={shared.head}>
          <div>
            <h1>Налаштування закладу</h1>
            <p>Профіль закладу, умови доставки, оплата та доступ персоналу.</p>
          </div>
          <SaveBar isNew={isNew} />
        </div>

        <div className={`${shared.chips} ${styles.venues}`}>
          {locations.map((l) => (
            <button key={l.id} type="button" className={shared.chip} aria-pressed={String(l.id) === selected} onClick={() => setParams({ venue: l.id })}>
              {l.name}{l.city && ` · ${l.city}`}{!l.is_active && ' (вимкнений)'}
            </button>
          ))}
          <button type="button" className={shared.chip} aria-pressed={isNew} onClick={() => setParams({ venue: 'new' })}>
            + Додати заклад
          </button>
        </div>
        {error && <p className={styles.error} role="alert">{error}</p>}

        <div className={styles.layout}>
          <div className={styles.column}>
            <Form id="venue-form" className={styles.card} noValidate>
              <div className={styles.cardHead}>
                <h2>Профіль закладу</h2>
                <span>Дані для сайту</span>
              </div>
              <div className={styles.pair}>
                <TextInput name="name" label="Назва закладу" maxLength={70} />
                <TextInput name="city" label="Місто" maxLength={100} />
                <TextInput name="phone" label="Телефон" type="tel" maxLength={20} />
                <TextInput name="instagram" label="Instagram" maxLength={150} />
              </div>
              <TextInput name="address" label="Адреса закладу" maxLength={200} placeholder="Не вказано" />
              <div className={styles.hours}>
                <TextInput name="timezone" label="Часовий пояс" maxLength={50} />
                <TextInput name="opening_time" label="Відкриття" type="time" />
                <TextInput name="closing_time" label="Закриття" type="time" />
              </div>
              <TextInput name="delivery_map_url" label="Карта зон доставки" maxLength={2000} placeholder="Не додано" hint="Вставте код <iframe> або посилання з Google My Maps." />
              <Field as={Switch} type="checkbox" name="is_active" label="Активний заклад" hint="Видимий гостям на сайті." />
              <p className={styles.small}>Лише назва обов’язкова. Неактивні заклади не показуються гостям на сайті.</p>
              <VenuePhoto current={location?.image_url} />
            </Form>

            {location && <DeliveryCard location={location} />}

            <section className={styles.card}>
              <h2>Робота із замовленнями</h2>
              <SettingsField title="Ручне оформлення">
                Офіціант або адміністратор оформлює доставку чи самовивіз. Сервер розраховує підсумок.
              </SettingsField>
              <SettingsField title="Оновлення статусу">
                Картка показує лише дозволені наступні дії. Для кухаря — «У роботі» та «Готово».
              </SettingsField>
              <p className={styles.small}>Нотатки персоналу не видно гостю.</p>
            </section>
          </div>

          <div className={styles.column}>
            <section className={styles.card}>
              <h2>Оплата на місці</h2>
              <p className={styles.small}>Спосіб оплати обирають під час оформлення замовлення.</p>
              <ul className={styles.methods}>
                <li>
                  <SettingsField title="Готівка">Гість платить готівкою при отриманні.</SettingsField>
                  <StatusBadge>На місці</StatusBadge>
                </li>
                <li>
                  <SettingsField title="Термінал">Гість платить карткою через термінал при отриманні.</SettingsField>
                  <StatusBadge>На місці</StatusBadge>
                </li>
              </ul>
              <p className={styles.warning}>
                <Icon name="warning" size={16} />
                Отримання грошей підтверджують у картці замовлення. Онлайн-оплата поки недоступна.
              </p>
            </section>
            <TeamCard locations={locations} />
          </div>
        </div>
      </>
    </Formik>
  )
}
