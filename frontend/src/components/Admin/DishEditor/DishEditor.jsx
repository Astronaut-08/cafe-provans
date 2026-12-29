import { Field, Form, Formik, useFormikContext } from 'formik'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useBlocker } from 'react-router-dom'
import {
  useCreateDishMutation,
  useSetDishLocationMutation,
  useUpdateDishMutation,
  useUploadDishImageMutation,
} from '../../../features/dishes/dishesApi'
import { formatPrice } from '../../../utils/format'
import Icon from '../../Shared/Icon/Icon'
import StatusBadge from '../../Shared/StatusBadge/StatusBadge'
import Switch from '../../Shared/Switch/Switch'
import TextInput from '../../Shared/TextInput/TextInput'
import styles from './DishEditor.module.css'

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const PHOTO_LIMIT = 5 * 1024 * 1024

// У формі id лежать рядками: чекбокси Formik працюють саме з ними
function toValues(dish, categories, locations) {
  const cities = dish
    ? dish.locations.filter((l) => l.is_available).map((l) => l.location_id)
    : locations.filter((l) => l.is_active).map((l) => l.id)
  return {
    name: dish?.name ?? '',
    category_id: String(dish?.category_id ?? categories[0]?.id ?? ''),
    price: dish?.price ?? '',
    weight: dish?.weight ?? '',
    diameter: dish?.diameter ?? '',
    description: dish?.description ?? '',
    badge: dish?.badge ?? '',
    is_available: dish?.is_available ?? true,
    show_on_home: dish?.show_on_home ?? false,
    allergens: dish?.allergens.map((a) => String(a.id)) ?? [],
    cities: cities.map(String),
    photo: null,
  }
}

const toPayload = (v) => ({
  name: v.name.trim(),
  category_id: Number(v.category_id),
  price: Number(v.price),
  weight: v.weight === '' ? null : Number(v.weight),
  diameter: v.diameter === '' ? null : Number(v.diameter),
  description: v.description.trim() || null,
  badge: v.badge.trim() || null,
  is_available: v.is_available,
  show_on_home: v.show_on_home,
  allergen_ids: v.allergens.map(Number).sort((a, b) => a - b),
})

function validate(values) {
  const errors = {}
  if (!values.name.trim()) errors.name = 'Вкажіть назву'
  if (!values.category_id) errors.category_id = 'Оберіть категорію'
  if (values.price === '') errors.price = 'Вкажіть ціну'
  else if (values.price < 0 || values.price > 100000) errors.price = 'Від 0 до 100 000'
  for (const [key, max] of [['weight', 100000], ['diameter', 200]]) {
    const value = values[key]
    if (value !== '' && (!Number.isInteger(value) || value < 1 || value > max)) errors[key] = 'Ціле число'
  }
  if (values.photo && !PHOTO_TYPES.includes(values.photo.type)) errors.photo = 'Потрібен JPG, PNG або WebP'
  else if (values.photo && values.photo.size > PHOTO_LIMIT) errors.photo = 'Файл більший за 5 МБ'
  return errors
}

const messageOf = (error) => error.data?.error?.message ?? 'Не вдалося зберегти. Перевірте з’єднання.'

// Питає перед тим, як незбережені зміни пропадуть
function UnsavedGuard({ skip }) {
  const { dirty } = useFormikContext()
  const blocker = useBlocker(
    useCallback(
      ({ currentLocation, nextLocation }) =>
        dirty && !skip.current &&
        currentLocation.pathname + currentLocation.search !== nextLocation.pathname + nextLocation.search,
      [dirty, skip],
    ),
  )

  useEffect(() => {
    if (blocker.state !== 'blocked') return
    if (window.confirm('Є незбережені зміни. Відкинути їх?')) blocker.proceed()
    else blocker.reset()
  }, [blocker])

  useEffect(() => {
    if (!dirty) return
    const warn = (e) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  return null
}

// Прев'ю вибраного файлу: тимчасова адреса живе, поки картинка на екрані
function FilePreview({ file }) {
  const attach = useCallback((img) => {
    const url = URL.createObjectURL(file)
    img.src = url
    return () => URL.revokeObjectURL(url)
  }, [file])

  return <img ref={attach} alt="Нове фото страви" />
}

function Photo({ current }) {
  const { values, errors, setFieldValue } = useFormikContext()
  const hasPhoto = Boolean(values.photo || current)

  return (
    <div className={styles.photo}>
      <div className={styles.media}>
        {values.photo ? <FilePreview file={values.photo} /> : current ? <img src={current} alt="Фото страви" /> : <Icon name="image" size={24} />}
      </div>
      <div>
        <label className={`btn btn-outline ${styles.upload}`}>
          <Icon name="image" size={16} />
          {hasPhoto ? 'Замінити фото' : 'Додати фото'}
          <input
            type="file"
            accept={PHOTO_TYPES.join(',')}
            className={styles.file}
            onChange={(e) => {
              setFieldValue('photo', e.target.files[0] ?? null)
              e.target.value = ''
            }}
          />
        </label>
        <p className={errors.photo ? styles.error : styles.hint}>{errors.photo ?? 'JPG, PNG або WebP · до 5 МБ'}</p>
      </div>
    </div>
  )
}

export default function DishEditor({ dish, categories, locations, allergens, onCreated, onClose }) {
  const [initialValues] = useState(() => toValues(dish, categories, locations))
  const saved = useRef(initialValues)
  const skipGuard = useRef(false)
  const [error, setError] = useState(null)
  const [createDish] = useCreateDishMutation()
  const [updateDish] = useUpdateDishMutation()
  const [setDishLocation] = useSetDishLocationMutation()
  const [uploadImage] = useUploadDishImageMutation()

  const create = async (values) => {
    const created = await createDish({
      ...toPayload(values),
      locations: values.cities.map((id) => ({ location_id: Number(id), is_available: true })),
    }).unwrap()

    let warning = null
    if (values.photo) {
      const upload = await uploadImage({ id: created.id, file: values.photo })
      if (upload.error) warning = `Страву створено, але фото не завантажилось: ${messageOf(upload.error)}`
    }
    skipGuard.current = true
    onCreated(created.id, warning)
  }

  const update = async (values, resetForm) => {
    const before = toPayload(saved.current)
    const changes = Object.fromEntries(
      Object.entries(toPayload(values)).filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(before[key])),
    )
    if (Object.keys(changes).length > 0) await updateDish({ id: dish.id, ...changes }).unwrap()

    // Заклади: шлемо лише ті, де галочку справді змінили. Власна ціна закладу зберігається
    for (const location of locations) {
      const key = String(location.id)
      const wanted = values.cities.includes(key)
      if (wanted === saved.current.cities.includes(key)) continue
      const link = dish.locations.find((l) => l.location_id === location.id)
      await setDishLocation({
        id: dish.id, locationId: location.id, is_available: wanted, price_override: link?.price_override ?? null,
      }).unwrap()
    }

    if (values.photo) await uploadImage({ id: dish.id, file: values.photo }).unwrap()

    saved.current = { ...values, photo: null }
    resetForm({ values: saved.current })
  }

  const submit = async (values, { resetForm }) => {
    setError(null)
    try {
      if (dish) await update(values, resetForm)
      else await create(values)
    } catch (e) {
      setError(messageOf(e))
    }
  }

  return (
    <Formik initialValues={initialValues} validate={validate} onSubmit={submit}>
      {({ dirty, isSubmitting, resetForm }) => (
        <Form className={styles.editor} noValidate aria-label={dish ? 'Редагування страви' : 'Нова страва'}>
          <UnsavedGuard skip={skipGuard} />

          <header className={styles.header}>
            <h2>{dish ? 'Редагування страви' : 'Нова страва'}</h2>
            {dirty && <StatusBadge tone="warning">Незбережені зміни</StatusBadge>}
          </header>

          <Photo current={dish?.image_url} />

          <TextInput name="name" label="Назва страви" maxLength={100} />
          <TextInput name="category_id" label="Категорія" as="select">
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </TextInput>
          <div className={styles.numbers}>
            <TextInput name="price" label="Ціна, ₴" type="number" min="0" step="0.01" inputMode="decimal" />
            <TextInput name="weight" label="Вага, г" type="number" min="1" inputMode="numeric" />
            <TextInput name="diameter" label="Діаметр, см" type="number" min="1" inputMode="numeric" />
          </div>
          <TextInput name="description" label="Склад / опис на сайті" as="textarea" rows={3} maxLength={2000} />
          <TextInput name="badge" label="Позначка" maxLength={200} placeholder="Наприклад: З дров’яної печі" />

          <fieldset className={styles.cities}>
            <legend>Доступність за містами</legend>
            <p className={styles.hint}>Оберіть міста, де цю страву можна замовити.</p>
            {locations.map((location) => {
              const override = dish?.locations.find((l) => l.location_id === location.id)?.price_override
              return (
                <label key={location.id} className={styles.check}>
                  <Field type="checkbox" name="cities" value={String(location.id)} />
                  <span>
                    {location.city}
                    {!location.is_active && ' · заклад вимкнений'}
                    {override != null && <small>своя ціна: {formatPrice(override)}</small>}
                  </span>
                </label>
              )
            })}
            <p className={styles.hint}>
              Глобальна наявність і доступність у місті враховуються разом. Нові міста не обираються автоматично.
            </p>
          </fieldset>

          <div className={styles.switches}>
            <Field as={Switch} type="checkbox" name="is_available" label="Доступна для замовлення" hint="Відображати кнопку додавання в кошик." />
            <Field as={Switch} type="checkbox" name="show_on_home" label="Показувати на головній" hint="У блоці рекомендованих страв." />
          </div>

          <fieldset className={styles.allergens}>
            <legend>Алергени · перевірити на кухні</legend>
            <div>
              {allergens.map((allergen) => (
                <label key={allergen.id}>
                  <Field type="checkbox" name="allergens" value={String(allergen.id)} />
                  <span>{allergen.name}</span>
                </label>
              ))}
            </div>
            <p className={styles.hint}>
              Склад та алергени використовуватиме AI-офіціант. Перед публікацією перевірте інформацію з кухнею.
            </p>
          </fieldset>

          {error && <p className={styles.error} role="alert">{error}</p>}

          <div className={styles.actions}>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting || (dish && !dirty)}>
              {isSubmitting ? 'Зберігаємо…' : dish ? 'Зберегти зміни' : 'Створити страву'}
            </button>
            <button
              type="button"
              className="btn btn-outline"
              disabled={isSubmitting || (dish && !dirty)}
              onClick={() => {
                setError(null)
                if (dish) return resetForm()
                skipGuard.current = true
                onClose()
              }}
            >
              Скасувати
            </button>
          </div>
          <p className={styles.hint} role="status">
            {dirty ? 'Зміни ще не опубліковані на сайті.' : dish ? 'Усі зміни збережено.' : ''}
          </p>
        </Form>
      )}
    </Formik>
  )
}
